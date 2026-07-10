'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import { AdminService, AuthenticatedContext } from '../../../server/services/AdminService';
import { ActionResponse } from '../types/admin.actions.types';
import { Incident, IncidentUpdate } from '@prisma/client';
import { z } from 'zod';

import { db } from '../../../lib/db';

const adminService = new AdminService();

// Schemas
const createIncidentSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  status: z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']),
  severity: z.enum(['MINOR', 'MAJOR', 'CRITICAL']),
  updateMessage: z.string().min(1, 'Initial update message is required').max(1000),
  affectedServiceIds: z
    .array(z.string().uuid())
    .min(1, 'At least one affected service is required'),
});

const resolveIncidentSchema = z.object({
  message: z.string().min(1, 'Resolution message is required').max(1000),
  updatedAt: z.string().min(1, 'updatedAt timestamp is required for concurrency control'),
});

const addIncidentUpdateSchema = z.object({
  status: z.enum(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED']),
  message: z.string().min(1, 'Update message is required').max(1000),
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

export async function createIncidentAction(rawInput: unknown): Promise<ActionResponse<Incident>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = createIncidentSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const incident = await adminService.createIncident(ctx, parsed.data);
    return { success: true, data: incident };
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

export async function resolveIncidentAction(
  incidentId: string,
  rawInput: unknown
): Promise<ActionResponse<Incident>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = resolveIncidentSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const incident = await adminService.resolveIncident(
      ctx,
      incidentId,
      parsed.data.message,
      parsed.data.updatedAt
    );
    return { success: true, data: incident };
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

export async function addIncidentUpdateAction(
  incidentId: string,
  rawInput: unknown
): Promise<ActionResponse<IncidentUpdate>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const parsed = addIncidentUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message || 'Validation failed',
        code: 'VALIDATION_FAILED',
      };
    }

    const update = await adminService.addIncidentUpdate(
      ctx,
      incidentId,
      parsed.data.status,
      parsed.data.message
    );
    return { success: true, data: update };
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
