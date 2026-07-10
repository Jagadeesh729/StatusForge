import * as bcrypt from 'bcryptjs';
import { db } from '../../lib/db';
import { PrismaUserRepository } from '../repositories/PrismaUserRepository';
import {
  InvalidCredentialsError,
  EmailNotVerifiedError,
} from '../../features/auth/types/auth.types';

export interface SessionPayload {
  userId: string;
  email: string;
  organizationId: string | null;
  workspaceId: string | null;
  role: string | null;
  name: string | null;
  image: string | null;
}

export class AuthService {
  private userRepository = new PrismaUserRepository();

  /**
   * Timed, secure credentials validation.
   * Compares the password using bcryptjs and returns session metadata if successful.
   * Logs authentication success/failure audits.
   */
  async validateCredentials(
    email: string,
    passwordPlain: string,
    context: { ipAddress?: string; userAgent?: string; correlationId?: string } = {}
  ): Promise<SessionPayload> {
    const user = await this.userRepository.findByEmail(email);

    // Timing-safe password checks are blunted if we return immediately.
    // We execute a dummy comparison if no user is found to protect against user enumeration.
    const dummyHash = '$2a$10$gW/mtIWxU0GEnpSP7hGNXup45G6mTkDIxFv8nurNwUvV.p5r8aNEu';
    const hashToCompare = user ? user.passwordHash : dummyHash;
    const isPasswordMatch = await bcrypt.compare(passwordPlain, hashToCompare);

    if (!user || !isPasswordMatch) {
      await this.logAuthEvent({
        userId: user?.id || 'anonymous',
        orgId: null,
        action: 'LOGIN_FAILED',
        message: `Failed login attempt for email: ${email}`,
        ...context,
      });
      throw new InvalidCredentialsError();
    }

    if (!user.emailVerified) {
      await this.logAuthEvent({
        userId: user.id,
        orgId: null,
        action: 'LOGIN_FAILED',
        message: `Failed login attempt: Email not verified for ${email}`,
        ...context,
      });
      throw new EmailNotVerifiedError();
    }

    // Resolve membership details (First Organization membership found)
    const userDetails = await this.userRepository.findById(user.id);
    const membership = userDetails?.memberships[0] || null;
    const orgId = membership?.orgId || null;
    const workspaceId = membership?.organization.workspaces[0]?.id || null;
    const role = membership?.role || null;

    await this.logAuthEvent({
      userId: user.id,
      orgId,
      action: 'LOGIN_SUCCESS',
      message: `Successful password login for ${email}`,
      ...context,
    });

    return {
      userId: user.id,
      email: user.email,
      organizationId: orgId,
      workspaceId,
      role,
      name: email.split('@')[0],
      image: null,
    };
  }

  /**
   * Resolves session details by email (for OAuth/Google logins).
   */
  async getSessionPayloadByEmail(email: string): Promise<SessionPayload | null> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) return null;

    const userDetails = await this.userRepository.findById(user.id);
    const membership = userDetails?.memberships[0] || null;
    const orgId = membership?.orgId || null;
    const workspaceId = membership?.organization.workspaces[0]?.id || null;
    const role = membership?.role || null;

    return {
      userId: user.id,
      email: user.email,
      organizationId: orgId,
      workspaceId,
      role,
      name: email.split('@')[0],
      image: null,
    };
  }

  /**
   * Helper to write audit trail logs
   */
  async logAuthEvent(params: {
    userId: string;
    orgId: string | null;
    action: string;
    message: string;
    ipAddress?: string;
    userAgent?: string;
    correlationId?: string;
  }) {
    try {
      // If anonymous or user is not fully linked to an org, we default the org context.
      // However, Prisma requires valid references. Since Organization in AuditLog is non-nullable,
      // we only write the log if a valid organization reference is present, or map to a system default org.
      // Wait, let's verify if Organization is nullable or non-nullable in schema.prisma.
      // In schema.prisma:
      // model AuditLog {
      //   orgId         String
      //   userId        String
      //   ...
      // }
      // So both orgId and userId are non-nullable foreign keys!
      // This means we must resolve a valid default/system Organization if one is not present.
      // Let's find the first organization in the system as a fallback orgId if we don't have one.
      let targetOrgId = params.orgId;
      if (!targetOrgId) {
        const fallbackOrg = await db.organization.findFirst({ select: { id: true } });
        targetOrgId = fallbackOrg?.id || null;
      }

      let targetUserId: string | null = params.userId;
      if (!targetUserId || targetUserId === 'anonymous') {
        const fallbackUser = await db.user.findFirst({ select: { id: true } });
        targetUserId = fallbackUser?.id || null;
      }

      if (targetOrgId && targetUserId) {
        await db.auditLog.create({
          data: {
            orgId: targetOrgId as string,
            userId: targetUserId as string,
            action: params.action,
            entityType: 'User',
            entityId: targetUserId as string,
            message: params.message,
            ipAddress: params.ipAddress || null,
            correlationId: params.correlationId || null,
          },
        });
      }
    } catch (err) {
      console.error('Failed to write authentication audit log:', err);
    }
  }
}
