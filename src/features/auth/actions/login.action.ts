'use server';

import { loginSchema, LoginInput } from '../schemas/login.schema';
import { AuthService } from '../../../server/services/AuthService';

export interface ActionResponse {
  success: boolean;
  error?: string;
}

export async function loginAction(
  data: LoginInput,
  context: { ipAddress?: string; userAgent?: string; correlationId?: string } = {}
): Promise<ActionResponse> {
  // 1. Zod input validation
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: 'Invalid input parameters provided.',
    };
  }

  const authService = new AuthService();

  try {
    // 2. Query business service layer
    await authService.validateCredentials(
      parsed.data.email,
      parsed.data.password,
      context
    );

    return { success: true };
  } catch (err: unknown) {
    // 3. Return user-friendly typed error messages
    const message = err instanceof Error ? err.message : 'Authentication failed. Please check your credentials.';
    return {
      success: false,
      error: message,
    };
  }
}
