import { Service, Incident, Maintenance, Prisma, IncidentUpdate } from '@prisma/client';
import { db } from '../../lib/db';
import { PrismaServiceRepository } from '../repositories/PrismaServiceRepository';
import { PrismaIncidentRepository } from '../repositories/PrismaIncidentRepository';
import { PrismaMaintenanceRepository } from '../repositories/PrismaMaintenanceRepository';
import { permissionService } from './PermissionService';
import { ServiceValidator } from './validators/ServiceValidator';
import { IncidentValidator } from './validators/IncidentValidator';
import { MaintenanceValidator } from './validators/MaintenanceValidator';
import { ConcurrencyConflictError, BusinessValidationError } from './validators/exceptions';
import { DomainEventBus } from '../events/DomainEvents';
import { Role } from '../../features/auth/types/auth.types';

export interface AuthenticatedContext {
  userId: string;
  orgId: string;
  orgSlug: string;
  role: Role;
  ipAddress?: string;
  userAgent?: string;
  correlationId?: string;
}

export class AdminService {
  private serviceRepo = new PrismaServiceRepository();
  private incidentRepo = new PrismaIncidentRepository();
  private maintenanceRepo = new PrismaMaintenanceRepository();

  private serviceValidator = new ServiceValidator(this.serviceRepo, this.incidentRepo);
  private incidentValidator = new IncidentValidator(this.incidentRepo);
  private maintenanceValidator = new MaintenanceValidator();

  /**
   * CREATE SERVICE
   */
  async createService(
    ctx: AuthenticatedContext,
    data: { name: string; description?: string; status: string; groupName?: string }
  ): Promise<Service> {
    permissionService.enforce(ctx.role, 'CREATE_SERVICE');
    await this.serviceValidator.validateNameUnique(data.name, ctx.orgId);

    const eventBus = new DomainEventBus();

    const service = await db.$transaction(
      async (tx) => {
        // Resolve next index index range
        const maxIndex = await tx.service.aggregate({
          where: { orgId: ctx.orgId, deletedAt: null },
          _max: { orderIndex: true },
        });
        const nextIndex = (maxIndex._max.orderIndex ?? -1) + 1;

        const created = await this.serviceRepo.create(
          {
            name: data.name,
            description: data.description || null,
            status: data.status as any,
            groupName: data.groupName || null,
            orderIndex: nextIndex,
            organization: { connect: { id: ctx.orgId } },
          },
          tx
        );

        // Audit Log
        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'SERVICE_CREATE',
            entityType: 'Service',
            entityId: created.id,
            newData: JSON.stringify(created),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return created;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'SERVICE_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { serviceId: service.id },
    });

    await eventBus.dispatch();
    return service;
  }

  /**
   * UPDATE SERVICE
   */
  async updateService(
    ctx: AuthenticatedContext,
    serviceId: string,
    data: {
      name?: string;
      description?: string;
      status?: string;
      groupName?: string;
      updatedAt: string;
    }
  ): Promise<Service> {
    permissionService.enforce(ctx.role, 'UPDATE_SERVICE');

    const oldSvc = await this.serviceRepo.findById(serviceId);
    if (!oldSvc) {
      throw new BusinessValidationError('Service not found.');
    }

    // Tenant Check
    if (oldSvc.orgId !== ctx.orgId) {
      throw new PermissionDeniedError();
    }

    // Optimistic Concurrency check
    if (oldSvc.updatedAt.toISOString() !== data.updatedAt) {
      throw new ConcurrencyConflictError();
    }

    if (data.name) {
      await this.serviceValidator.validateNameUnique(data.name, ctx.orgId, serviceId);
    }

    const eventBus = new DomainEventBus();

    const service = await db.$transaction(
      async (tx) => {
        const updateData: Prisma.ServiceUpdateInput = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description || null;
        if (data.status !== undefined) updateData.status = data.status as any;
        if (data.groupName !== undefined) updateData.groupName = data.groupName || null;

        const updated = await this.serviceRepo.update(serviceId, updateData, tx);

        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'SERVICE_UPDATE',
            entityType: 'Service',
            entityId: updated.id,
            oldData: JSON.stringify(oldSvc),
            newData: JSON.stringify(updated),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return updated;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'SERVICE_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { serviceId: service.id },
    });

    await eventBus.dispatch();
    return service;
  }

  /**
   * DELETE SERVICE
   */
  async deleteService(ctx: AuthenticatedContext, serviceId: string): Promise<Service> {
    permissionService.enforce(ctx.role, 'DELETE_SERVICE');

    const oldSvc = await this.serviceRepo.findById(serviceId);
    if (!oldSvc) {
      throw new BusinessValidationError('Service not found.');
    }

    if (oldSvc.orgId !== ctx.orgId) {
      throw new PermissionDeniedError();
    }

    await this.serviceValidator.validateDeletionAllowed(serviceId);

    const eventBus = new DomainEventBus();

    const service = await db.$transaction(
      async (tx) => {
        const deleted = await this.serviceRepo.delete(serviceId, tx);

        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'SERVICE_DELETE',
            entityType: 'Service',
            entityId: deleted.id,
            oldData: JSON.stringify(oldSvc),
            newData: JSON.stringify(deleted),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return deleted;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'SERVICE_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { serviceId: service.id },
    });

    await eventBus.dispatch();
    return service;
  }

  /**
   * REORDER SERVICES
   */
  async reorderServices(
    ctx: AuthenticatedContext,
    serviceOrders: { id: string; orderIndex: number }[]
  ): Promise<void> {
    permissionService.enforce(ctx.role, 'UPDATE_SERVICE');

    const eventBus = new DomainEventBus();

    await db.$transaction(
      async (tx) => {
        // Validate all services belong to tenant orgId
        for (const order of serviceOrders) {
          const svc = await this.serviceRepo.findById(order.id, tx);
          if (!svc || svc.orgId !== ctx.orgId) {
            throw new PermissionDeniedError('Cannot reorder services belonging to another tenant.');
          }
        }

        await this.serviceRepo.reorder(serviceOrders, tx);

        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'SERVICE_REORDER',
            entityType: 'Service',
            entityId: 'bulk',
            newData: JSON.stringify(serviceOrders),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'SERVICE_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { reordered: serviceOrders.map((s) => s.id) },
    });

    await eventBus.dispatch();
  }

  /**
   * CREATE INCIDENT
   */
  async createIncident(
    ctx: AuthenticatedContext,
    data: {
      title: string;
      status: string;
      severity: string;
      updateMessage: string;
      affectedServiceIds: string[];
    }
  ): Promise<Incident> {
    permissionService.enforce(ctx.role, 'CREATE_INCIDENT');
    this.incidentValidator.validateAffectedServices(data.affectedServiceIds);

    const eventBus = new DomainEventBus();

    const incident = await db.$transaction(
      async (tx) => {
        // Enforce status maps to service state triggers
        let mappedSvcStatus: any = 'OPERATIONAL';
        if (data.severity === 'CRITICAL') mappedSvcStatus = 'MAJOR_OUTAGE';
        else if (data.severity === 'MAJOR') mappedSvcStatus = 'PARTIAL_OUTAGE';
        else if (data.severity === 'MINOR') mappedSvcStatus = 'DEGRADED';

        // 1. Update affected services status states
        for (const serviceId of data.affectedServiceIds) {
          const oldSvc = await this.serviceRepo.findById(serviceId, tx);
          if (!oldSvc || oldSvc.orgId !== ctx.orgId) {
            throw new PermissionDeniedError(
              'Cannot modify services outside your tenant organization.'
            );
          }
          await this.serviceRepo.update(serviceId, { status: mappedSvcStatus }, tx);
        }

        // 2. Create Incident and initial IncidentUpdate
        const created = await this.incidentRepo.create(
          {
            title: data.title,
            status: data.status as any,
            severity: data.severity as any,
            organization: { connect: { id: ctx.orgId } },
          },
          data.updateMessage,
          data.affectedServiceIds,
          ctx.userId,
          tx
        );

        // Audit Log
        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'INCIDENT_CREATE',
            entityType: 'Incident',
            entityId: created.id,
            newData: JSON.stringify(created),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return created;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'INCIDENT_CREATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { incidentId: incident.id },
    });

    await eventBus.dispatch();
    return incident;
  }

  /**
   * RESOLVE INCIDENT
   */
  async resolveIncident(
    ctx: AuthenticatedContext,
    incidentId: string,
    message: string,
    updatedAt: string
  ): Promise<Incident> {
    permissionService.enforce(ctx.role, 'RESOLVE_INCIDENT');
    await this.incidentValidator.validateNotAlreadyResolved(incidentId);

    const oldInc = await this.incidentRepo.findById(incidentId);
    if (!oldInc) {
      throw new BusinessValidationError('Incident not found.');
    }

    if (oldInc.orgId !== ctx.orgId) {
      throw new PermissionDeniedError();
    }

    // Optimistic Concurrency check
    if (oldInc.updatedAt.toISOString() !== updatedAt) {
      throw new ConcurrencyConflictError();
    }

    const eventBus = new DomainEventBus();

    const incident = await db.$transaction(
      async (tx) => {
        // 1. Update incident status
        const updated = await this.incidentRepo.update(
          incidentId,
          {
            status: 'RESOLVED',
          },
          tx
        );

        // 2. Add final update message
        await this.incidentRepo.addUpdate(incidentId, 'RESOLVED', message, ctx.userId, tx);

        // 3. Restore affected services status back to OPERATIONAL
        for (const affSvc of oldInc.affectedServices) {
          await this.serviceRepo.update(affSvc.serviceId, { status: 'OPERATIONAL' }, tx);
        }

        // Audit Log
        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'INCIDENT_RESOLVE',
            entityType: 'Incident',
            entityId: updated.id,
            oldData: JSON.stringify(oldInc),
            newData: JSON.stringify(updated),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return updated;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'INCIDENT_RESOLVED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { incidentId: incident.id },
    });

    await eventBus.dispatch();
    return incident;
  }

  /**
   * ADD INCIDENT UPDATE
   */
  async addIncidentUpdate(
    ctx: AuthenticatedContext,
    incidentId: string,
    status: string,
    message: string
  ): Promise<IncidentUpdate> {
    permissionService.enforce(ctx.role, 'UPDATE_INCIDENT');
    await this.incidentValidator.validateNotAlreadyResolved(incidentId);

    const oldInc = await this.incidentRepo.findById(incidentId);
    if (!oldInc || oldInc.orgId !== ctx.orgId) {
      throw new PermissionDeniedError('Incident not found or unauthorized.');
    }

    const eventBus = new DomainEventBus();

    const update = await db.$transaction(
      async (tx) => {
        // 1. Update parent status if changing
        if (status !== oldInc.status) {
          await this.incidentRepo.update(incidentId, { status: status as any }, tx);
        }

        // 2. Create timeline update
        const createdUpdate = await this.incidentRepo.addUpdate(
          incidentId,
          status,
          message,
          ctx.userId,
          tx
        );

        // Audit Log
        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'INCIDENT_UPDATE',
            entityType: 'IncidentUpdate',
            entityId: createdUpdate.id,
            newData: JSON.stringify(createdUpdate),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return createdUpdate;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'INCIDENT_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { incidentId, updateId: update.id },
    });

    await eventBus.dispatch();
    return update;
  }

  /**
   * CREATE MAINTENANCE
   */
  async createMaintenance(
    ctx: AuthenticatedContext,
    data: { title: string; description?: string; scheduledStart: string; scheduledEnd: string }
  ): Promise<Maintenance> {
    permissionService.enforce(ctx.role, 'CREATE_MAINTENANCE');

    const start = new Date(data.scheduledStart);
    const end = new Date(data.scheduledEnd);

    this.maintenanceValidator.validateDateRange(start, end);
    this.maintenanceValidator.validateNotPast(start);

    const eventBus = new DomainEventBus();

    const maintenance = await db.$transaction(
      async (tx) => {
        const created = await this.maintenanceRepo.create(
          {
            title: data.title,
            description: data.description || null,
            scheduledStart: start,
            scheduledEnd: end,
            organization: { connect: { id: ctx.orgId } },
          },
          tx
        );

        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'MAINTENANCE_CREATE',
            entityType: 'Maintenance',
            entityId: created.id,
            newData: JSON.stringify(created),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return created;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'MAINTENANCE_SCHEDULED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { maintenanceId: maintenance.id },
    });

    await eventBus.dispatch();
    return maintenance;
  }

  /**
   * UPDATE MAINTENANCE
   */
  async updateMaintenance(
    ctx: AuthenticatedContext,
    maintenanceId: string,
    data: {
      title?: string;
      description?: string;
      status?: string;
      scheduledStart?: string;
      scheduledEnd?: string;
      updatedAt: string;
    }
  ): Promise<Maintenance> {
    permissionService.enforce(ctx.role, 'CREATE_MAINTENANCE');

    const oldMaint = await this.maintenanceRepo.findById(maintenanceId);
    if (!oldMaint || oldMaint.orgId !== ctx.orgId) {
      throw new PermissionDeniedError('Maintenance window not found.');
    }

    if (oldMaint.updatedAt.toISOString() !== data.updatedAt) {
      throw new ConcurrencyConflictError();
    }

    const start = data.scheduledStart ? new Date(data.scheduledStart) : oldMaint.scheduledStart;
    const end = data.scheduledEnd ? new Date(data.scheduledEnd) : oldMaint.scheduledEnd;

    this.maintenanceValidator.validateDateRange(start, end);

    const eventBus = new DomainEventBus();

    const maintenance = await db.$transaction(
      async (tx) => {
        const updateData: Prisma.MaintenanceUpdateInput = {};
        if (data.title !== undefined) updateData.title = data.title;
        if (data.description !== undefined) updateData.description = data.description || null;
        if (data.status !== undefined) updateData.status = data.status as any;
        if (data.scheduledStart !== undefined) updateData.scheduledStart = start;
        if (data.scheduledEnd !== undefined) updateData.scheduledEnd = end;

        const updated = await this.maintenanceRepo.update(maintenanceId, updateData, tx);

        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'MAINTENANCE_UPDATE',
            entityType: 'Maintenance',
            entityId: updated.id,
            oldData: JSON.stringify(oldMaint),
            newData: JSON.stringify(updated),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return updated;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: maintenance.status === 'COMPLETED' ? 'MAINTENANCE_COMPLETED' : 'MAINTENANCE_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { maintenanceId: maintenance.id },
    });

    await eventBus.dispatch();
    return maintenance;
  }

  /**
   * DELETE MAINTENANCE
   */
  async deleteMaintenance(ctx: AuthenticatedContext, maintenanceId: string): Promise<Maintenance> {
    permissionService.enforce(ctx.role, 'CREATE_MAINTENANCE');

    const oldMaint = await this.maintenanceRepo.findById(maintenanceId);
    if (!oldMaint || oldMaint.orgId !== ctx.orgId) {
      throw new PermissionDeniedError('Maintenance window not found.');
    }

    const eventBus = new DomainEventBus();

    const maintenance = await db.$transaction(
      async (tx) => {
        const deleted = await this.maintenanceRepo.delete(maintenanceId, tx);

        await tx.auditLog.create({
          data: {
            orgId: ctx.orgId,
            userId: ctx.userId,
            action: 'MAINTENANCE_DELETE',
            entityType: 'Maintenance',
            entityId: deleted.id,
            oldData: JSON.stringify(oldMaint),
            newData: JSON.stringify(deleted),
            correlationId: ctx.correlationId || null,
            ipAddress: ctx.ipAddress || null,
          },
        });

        return deleted;
      },
      { maxWait: 15000, timeout: 20000 }
    );

    eventBus.queueEvent({
      type: 'MAINTENANCE_UPDATED',
      orgId: ctx.orgId,
      orgSlug: ctx.orgSlug,
      timestamp: new Date(),
      payload: { maintenanceId: maintenance.id },
    });

    await eventBus.dispatch();
    return maintenance;
  }
}

class PermissionDeniedError extends Error {
  constructor(message: string = 'Permission Denied') {
    super(message);
    this.name = 'PermissionDeniedError';
  }
}
