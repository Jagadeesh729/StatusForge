'use server';

import { subscriberService } from '../../../server/services/SubscriberService';
import { ActionResponse } from '../../admin/types/admin.actions.types';
import { z } from 'zod';

const emailSchema = z.string().email('Please enter a valid email address.');

export async function subscribeAction(
  orgSlug: string,
  email: string
): Promise<ActionResponse<{ status: string }>> {
  try {
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) {
      return {
        success: false,
        error: parsedEmail.error.errors[0]?.message || 'Invalid email format.',
        code: 'VALIDATION_FAILED',
      };
    }

    const result = await subscriberService.subscribe(orgSlug, parsedEmail.data);
    return { success: true, data: result };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'An unexpected error occurred.',
      code: err.name === 'BusinessValidationError' ? 'VALIDATION_FAILED' : 'SYSTEM_ERROR',
    };
  }
}
