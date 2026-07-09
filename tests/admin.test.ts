import { describe, it, expect, beforeAll, vi } from 'vitest';
import { db } from '../src/lib/db';
import { permissionService } from '../src/server/services/PermissionService';
import { ServiceValidator } from '../src/server/services/validators/ServiceValidator';
import { IncidentValidator } from '../src/server/services/validators/IncidentValidator';
import { MaintenanceValidator } from '../src/server/services/validators/MaintenanceValidator';
import { PrismaServiceRepository } from '../src/server/repositories/PrismaServiceRepository';
import { PrismaIncidentRepository } from '../src/server/repositories/PrismaIncidentRepository';
import { PrismaMaintenanceRepository } from '../src/server/repositories/PrismaMaintenanceRepository';
import { AdminService, AuthenticatedContext } from '../src/server/services/AdminService';
import { subscriberService } from '../src/server/services/SubscriberService';
import { NotificationQueue } from '../src/server/notifications/NotificationService';

vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
}));

describe('PermissionService Unit Tests', () => {
  it('should enforce OWNER role permissions correctly', () => {
    expect(() => permissionService.enforce('OWNER', 'CREATE_SERVICE')).not.toThrow();
    expect(() => permissionService.enforce('OWNER', 'DELETE_SERVICE')).not.toThrow();
    expect(() => permissionService.enforce('OWNER', 'CREATE_INCIDENT')).not.toThrow();
    expect(() => permissionService.enforce('OWNER', 'VIEW_AUDIT_LOGS')).not.toThrow();
  });

  it('should enforce ADMIN role permissions correctly', () => {
    expect(() => permissionService.enforce('ADMIN', 'CREATE_SERVICE')).not.toThrow();
    expect(() => permissionService.enforce('ADMIN', 'CREATE_INCIDENT')).not.toThrow();
    expect(() => permissionService.enforce('ADMIN', 'VIEW_AUDIT_LOGS')).not.toThrow();
    // ADMIN lacks DELETE_SERVICE in standard settings permission check
    expect(() => permissionService.enforce('ADMIN', 'DELETE_SERVICE')).toThrow();
  });

  it('should enforce EDITOR role permissions correctly', () => {
    expect(() => permissionService.enforce('EDITOR', 'CREATE_INCIDENT')).toThrow();
    expect(() => permissionService.enforce('EDITOR', 'UPDATE_INCIDENT')).not.toThrow();
    expect(() => permissionService.enforce('EDITOR', 'CREATE_SERVICE')).toThrow();
    expect(() => permissionService.enforce('EDITOR', 'VIEW_AUDIT_LOGS')).toThrow();
  });

  it('should enforce VIEWER role permissions correctly', () => {
    expect(() => permissionService.enforce('VIEWER', 'CREATE_INCIDENT')).toThrow();
    expect(() => permissionService.enforce('VIEWER', 'UPDATE_SERVICE')).toThrow();
  });
});

describe('Business Validators Unit Tests', () => {
  const serviceRepo = new PrismaServiceRepository();
  const incidentRepo = new PrismaIncidentRepository();
  const serviceValidator = new ServiceValidator(serviceRepo, incidentRepo);
  const incidentValidator = new IncidentValidator(incidentRepo);
  const maintenanceValidator = new MaintenanceValidator();

  it('should validate incident affected service arrays', () => {
    expect(() => incidentValidator.validateAffectedServices([])).toThrow();
    expect(() => incidentValidator.validateAffectedServices(['some-uuid'])).not.toThrow();
  });

  it('should validate maintenance schedule date ranges', () => {
    const now = new Date();
    const start = new Date(now.getTime() + 10 * 60 * 1000);
    const endInvalid = new Date(now.getTime() + 5 * 60 * 1000);
    const endValid = new Date(now.getTime() + 30 * 60 * 1000);

    expect(() => maintenanceValidator.validateDateRange(start, endInvalid)).toThrow();
    expect(() => maintenanceValidator.validateDateRange(start, endValid)).not.toThrow();
  });

  it('should validate scheduled maintenance start date is not in the past', () => {
    const past = new Date(Date.now() - 30 * 60 * 1000);
    const future = new Date(Date.now() + 30 * 60 * 1000);

    expect(() => maintenanceValidator.validateNotPast(past)).toThrow();
    expect(() => maintenanceValidator.validateNotPast(future)).not.toThrow();
  });
});

describe('AdminService & Database Mutator Integration Tests', () => {
  const adminService = new AdminService();
  let ctx: AuthenticatedContext;
  let serviceId: string;
  let serviceUpdatedAt: string;

  beforeAll(async () => {
    // Resolve seeds
    const org = await db.organization.findFirst({ where: { slug: 'acme' } });
    const user = await db.user.findFirst({ where: { email: 'admin@acme.com' } });

    if (!org || !user) {
      throw new Error('Database seeding verify failure: could not find acme organization or admin user.');
    }

    ctx = {
      userId: user.id,
      orgId: org.id,
      orgSlug: org.slug,
      role: 'OWNER',
      correlationId: 'test-correlation-uuid',
      ipAddress: '127.0.0.1',
    };
  });

  it('should successfully create a new service', async () => {
    const svc = await adminService.createService(ctx, {
      name: 'Authentication Pipeline Test',
      description: 'Verifies database service creation',
      status: 'OPERATIONAL',
    });

    expect(svc).not.toBeNull();
    expect(svc.name).toBe('Authentication Pipeline Test');
    expect(svc.orderIndex).toBeGreaterThanOrEqual(0);

    serviceId = svc.id;
    serviceUpdatedAt = svc.updatedAt.toISOString();
  });

  it('should throw BusinessValidationError on duplicate service names', async () => {
    await expect(
      adminService.createService(ctx, {
        name: 'Authentication Pipeline Test',
        status: 'OPERATIONAL',
      })
    ).rejects.toThrow();
  });

  it('should update service properties cleanly', async () => {
    const updated = await adminService.updateService(ctx, serviceId, {
      description: 'Updated pipeline description description',
      updatedAt: serviceUpdatedAt,
    });

    expect(updated.description).toBe('Updated pipeline description description');
    serviceUpdatedAt = updated.updatedAt.toISOString();
  });

  it('should throw ConcurrencyConflictError on stale service updates (OCC)', async () => {
    await expect(
      adminService.updateService(ctx, serviceId, {
        description: 'Stale update write',
        updatedAt: new Date(Date.now() - 100000).toISOString(), // outdated timestamp
      })
    ).rejects.toThrow();
  });

  it('should declare a system incident and degrade service status', async () => {
    const incident = await adminService.createIncident(ctx, {
      title: 'Auth Pipeline Latency',
      status: 'INVESTIGATING',
      severity: 'CRITICAL',
      updateMessage: 'We are investigating latency latency spikes on authentication pipelines.',
      affectedServiceIds: [serviceId],
    });

    expect(incident).not.toBeNull();
    expect(incident.status).toBe('INVESTIGATING');
    expect(incident.severity).toBe('CRITICAL');

    // Confirm that the service state was degraded to MAJOR_OUTAGE atomically
    const svc = await db.service.findUnique({ where: { id: serviceId } });
    expect(svc?.status).toBe('MAJOR_OUTAGE');
  });

  it('should block deletion of services with active unresolved incidents', async () => {
    await expect(adminService.deleteService(ctx, serviceId)).rejects.toThrow();
  });

  it('should resolve incident and restore service status to operational', async () => {
    const openInc = await db.incident.findFirst({
      where: { orgId: ctx.orgId, status: { in: ['INVESTIGATING', 'IDENTIFIED', 'MONITORING'] } },
      orderBy: { createdAt: 'desc' },
    });

    expect(openInc).not.toBeNull();

    if (openInc) {
      const resolved = await adminService.resolveIncident(
        ctx,
        openInc.id,
        'Issue resolved: DB connections pooled.',
        openInc.updatedAt.toISOString()
      );
      expect(resolved.status).toBe('RESOLVED');

      // Verify service restored to OPERATIONAL status
      const svc = await db.service.findUnique({ where: { id: serviceId } });
      expect(svc?.status).toBe('OPERATIONAL');
    }
  });

  it('should successfully delete service properties', async () => {
    const deleted = await adminService.deleteService(ctx, serviceId);
    expect(deleted.deletedAt).not.toBeNull();
  });
});

describe('Subscriber & Notification Integration Tests', () => {
  const adminService = new AdminService();
  let ctx: AuthenticatedContext;
  let capturedToken: string = '';
  let subId: string;

  beforeAll(async () => {
    const org = await db.organization.findFirst({ where: { slug: 'acme' } });
    const user = await db.user.findFirst({ where: { email: 'admin@acme.com' } });

    if (!org || !user) throw new Error('Seeds missing.');

    ctx = {
      userId: user.id,
      orgId: org.id,
      orgSlug: org.slug,
      role: 'OWNER',
    };

    // Spy on the email mock to extract the raw UUID token
    vi.spyOn(NotificationQueue.getService().provider, 'sendVerificationEmail')
      .mockImplementation(async (email: any, orgName: any, token: any) => {
        capturedToken = token;
      });
  });

  it('should successfully register a pending subscription and trigger email mock', async () => {
    const result = await subscriberService.subscribe('acme', 'subscriber-test@example.com');
    expect(result.status).toBe('CREATED');
    expect(capturedToken).not.toBe('');

    const sub = await db.subscriber.findFirst({ where: { email: 'subscriber-test@example.com' } });
    expect(sub).not.toBeNull();
    expect(sub?.status).toBe('PENDING');
    subId = sub!.id;
  });

  it('should trigger resent state on duplicate pending subscription attempts', async () => {
    capturedToken = '';
    const result = await subscriberService.subscribe('acme', 'subscriber-test@example.com');
    expect(result.status).toBe('RESENT');
    expect(capturedToken).not.toBe('');
  });

  it('should fail to verify subscription with an invalid token', async () => {
    await expect(subscriberService.verify('invalid-token-uuid')).rejects.toThrow();
  });

  it('should successfully verify subscription using the captured raw token', async () => {
    const verified = await subscriberService.verify(capturedToken);
    expect(verified.status).toBe('VERIFIED');
    expect(verified.verifiedAt).not.toBeNull();
  });

  it('should successfully unsubscribe using secure verification link', async () => {
    const unsubscribed = await subscriberService.unsubscribe(capturedToken);
    expect(unsubscribed.status).toBe('UNSUBSCRIBED');
  });

  it('should allow admins to resend verification and log audit trails', async () => {
    capturedToken = '';
    await subscriberService.resendVerification(subId, ctx.userId);
    expect(capturedToken).not.toBe('');

    const sub = await db.subscriber.findUnique({ where: { id: subId } });
    expect(sub?.status).toBe('PENDING');

    const audit = await db.auditLog.findFirst({
      where: { orgId: ctx.orgId, action: 'SUBSCRIBER_RESEND_VERIFY' },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit).not.toBeNull();
  });

  it('should successfully delete subscription records', async () => {
    const deleted = await subscriberService.removeSubscription(subId, ctx.userId);
    expect(deleted).not.toBeNull();

    const sub = await db.subscriber.findUnique({ where: { id: subId } });
    expect(sub).toBeNull();
  });
});
