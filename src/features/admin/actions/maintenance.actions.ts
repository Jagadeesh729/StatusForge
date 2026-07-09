'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import { AdminService, AuthenticatedContext } from '../../../server/services/AdminService';
import { ActionResponse } from '../types/admin.actions.types';
import { Maintenance } from '@prisma/client';
import { z } from 'zod';

import { db } from '../../../lib/db';

const adminService = new AdminService();

// Schemas
const createMaintenanceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(1000).optional(),
  scheduledStart: z.string().min(1, 'Start date is required'),
  scheduledEnd: z.string().min(1, 'End date is required'),
});

const updateMaintenanceSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(1000).optional(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  scheduledStart: z.string().optional(),
  scheduledEnd: z.string().optional(),
  updatedAt: z.string().min(1, 'updatedAt timestamp is required for concurrency control'),
});

/**
   * Helper to build request context from NextAuth session and request headers.
   */
async function getAuthContext(): Promise<AuthenticatedContext | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    return null;
  }

  const reqHeaders = await import('next/headers').then((mod) => mod.headers());
  const ipAddress = reqHeaders.get('x-forwarded-for') || undefined;
  const userAgent = reqHeaders.get('user-agent') || undefined;
  const correlationId = reqHeaders.get('x-request-id') || undefined;

  const org = await db.organization.findUnique({
    where: { id: session.user.organizationId },
    select: { slug: true },
  });

  return {
    userId: session.user.id,
    orgId: session.user.organizationId,
    orgSlug: org?.slug || 'acme',
    role: (session.user.role as any) || 'VIEWER',
    ipAddress,
    userAgent,
    correlationId,
  };
}

export async function createMaintenanceAction(
  rawInput: unknown
): Promise<ActionResponse<Maintenance>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = createMaintenanceSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const maintenance = await adminService.createMaintenance(ctx, parsed.data);
    return { success: true, data: maintenance };
  } catch (err: any) {
    if (err.name === 'PermissionDeniedError') {
      return { success: false, error: err.message, code: 'FORBIDDEN' };
    }
    return {
      success: false,
      error: err.message || 'System error occurred',
      code: err.name === 'BusinessValidationError' ? 'VALIDATION_FAILED' : 'SYSTEM_ERROR',
    };
  }
}

export async function updateMaintenanceAction(
  maintenanceId: string,
  rawInput: unknown
): Promise<ActionResponse<Maintenance>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = updateMaintenanceSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const maintenance = await adminService.updateMaintenance(ctx, maintenanceId, parsed.data);
    return { success: true, data: maintenance };
  } catch (err: any) {
    if (err.name === 'PermissionDeniedError') {
      return { success: false, error: err.message, code: 'FORBIDDEN' };
    }
    if (err.name === 'ConcurrencyConflictError') {
      return { success: false, error: err.message, code: 'CONCURRENCY_ERROR' };
    }
    return {
      success: false,
      error: err.message || 'System error occurred',
      code: err.name === 'BusinessValidationError' ? 'VALIDATION_FAILED' : 'SYSTEM_ERROR',
    };
  }
}

export async function deleteMaintenanceAction(
  maintenanceId: string
): Promise<ActionResponse<Maintenance>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const maintenance = await adminService.deleteMaintenance(ctx, maintenanceId);
    return { success: true, data: maintenance };
  } catch (err: any) {
    if (err.name === 'PermissionDeniedError') {
      return { success: false, error: err.message, code: 'FORBIDDEN' };
    }
    return {
      success: false,
      error: err.message || 'System error occurred',
      code: err.name === 'BusinessValidationError' ? 'VALIDATION_FAILED' : 'SYSTEM_ERROR',
    };
  }
}
