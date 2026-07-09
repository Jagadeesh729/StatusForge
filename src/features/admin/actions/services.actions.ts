'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import { AdminService, AuthenticatedContext } from '../../../server/services/AdminService';
import { ActionResponse } from '../types/admin.actions.types';
import { Service } from '@prisma/client';
import { z } from 'zod';
import { db } from '../../../lib/db';

const adminService = new AdminService();

// Schemas
const createServiceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  status: z.enum(['OPERATIONAL', 'DEGRADED', 'PARTIAL_OUTAGE', 'MAJOR_OUTAGE']),
  groupName: z.string().max(100).optional(),
});

const updateServiceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  status: z.enum(['OPERATIONAL', 'DEGRADED', 'PARTIAL_OUTAGE', 'MAJOR_OUTAGE']).optional(),
  groupName: z.string().max(100).optional(),
  updatedAt: z.string().min(1, 'updatedAt timestamp is required for concurrency control'),
});

const serviceOrderSchema = z.object({
  id: z.string().uuid(),
  orderIndex: z.number().int().min(0),
});

const reorderSchema = z.array(serviceOrderSchema);

/**
   * Helper to build request context from NextAuth session and request headers.
   */
async function getAuthContext(): Promise<AuthenticatedContext | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    return null;
  }

  // Next.js 15: await headers() to get request headers!
  // In Next.js 15, headers() returns a promise!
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

export async function createServiceAction(
  rawInput: unknown
): Promise<ActionResponse<Service>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = createServiceSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const service = await adminService.createService(ctx, parsed.data);
    return { success: true, data: service };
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

export async function updateServiceAction(
  serviceId: string,
  rawInput: unknown
): Promise<ActionResponse<Service>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = updateServiceSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const service = await adminService.updateService(ctx, serviceId, parsed.data);
    return { success: true, data: service };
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

export async function deleteServiceAction(
  serviceId: string
): Promise<ActionResponse<Service>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const service = await adminService.deleteService(ctx, serviceId);
    return { success: true, data: service };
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

export async function reorderServicesAction(
  rawInput: unknown
): Promise<ActionResponse<void>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = reorderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: 'Invalid sorting indexes configuration',
        code: 'VALIDATION_FAILED',
      };
    }

    await adminService.reorderServices(ctx, parsed.data);
    return { success: true, data: undefined };
  } catch (err: any) {
    if (err.name === 'PermissionDeniedError') {
      return { success: false, error: err.message, code: 'FORBIDDEN' };
    }
    return {
      success: false,
      error: err.message || 'System error occurred',
      code: 'SYSTEM_ERROR',
    };
  }
}
