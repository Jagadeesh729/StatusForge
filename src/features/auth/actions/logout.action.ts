'use server';

import { AuthService } from '../../../server/services/AuthService';

export async function logoutAction(params: {
  userId: string;
  orgId: string | null;
}) {
  const authService = new AuthService();

  await authService.logAuthEvent({
    userId: params.userId,
    orgId: params.orgId,
    action: 'LOGOUT',
    message: `User signed out of session: ${params.userId}`,
  });

  return { success: true };
}
