'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import { subscriberService } from '../../../server/services/SubscriberService';
import { permissionService } from '../../../server/services/PermissionService';
import { ActionResponse } from '../types/admin.actions.types';

async function getAuthContext() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.organizationId) {
    return null;
  }
  return {
    userId: session.user.id,
    orgId: session.user.organizationId,
    role: (session.user.role as any) || 'VIEWER',
  };
}

export async function deleteSubscriberAction(subscriberId: string): Promise<ActionResponse<void>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    permissionService.enforce(ctx.role, 'VIEW_AUDIT_LOGS'); // Only OWNER/ADMIN can read/delete subscriber lists

    await subscriberService.removeSubscription(subscriberId, ctx.userId);
    return { success: true, data: undefined };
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

export async function resendVerificationAction(
  subscriberId: string
): Promise<ActionResponse<void>> {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    permissionService.enforce(ctx.role, 'VIEW_AUDIT_LOGS');

    await subscriberService.resendVerification(subscriberId, ctx.userId);
    return { success: true, data: undefined };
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
