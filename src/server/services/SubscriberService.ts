import crypto from 'crypto';
import { Subscriber } from '@prisma/client';
import { prismaSubscriberRepository } from '../repositories/PrismaSubscriberRepository';
import { PrismaServiceRepository } from '../repositories/PrismaServiceRepository';
import { NotificationQueue } from '../notifications/NotificationService';
import { BusinessValidationError } from './validators/exceptions';
import { db } from '../../lib/db';

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export class SubscriberService {
  private subscriberRepo = prismaSubscriberRepository;
  private serviceRepo = new PrismaServiceRepository();

  /**
   * Helper to validate email format.
   */
  private validateEmail(email: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BusinessValidationError('Please enter a valid email address.');
    }
  }

  /**
   * Create a new subscription record (Double Opt-In process)
   */
  async subscribe(
    orgSlug: string,
    email: string
  ): Promise<{ status: 'CREATED' | 'ALREADY_VERIFIED' | 'RESENT' }> {
    this.validateEmail(email);

    const org = await this.serviceRepo.findOrgBySlug(orgSlug);
    if (!org) {
      throw new BusinessValidationError('Organization not found.');
    }

    // Retrieve organization ID from database
    const orgRecord = await db.organization.findUnique({
      where: { slug: orgSlug.toLowerCase() },
    });
    if (!orgRecord) {
      throw new BusinessValidationError('Organization not found.');
    }

    const orgId = orgRecord.id;

    // Check duplicate
    const existing = await this.subscriberRepo.findByEmailAndOrgId(email, orgId);

    if (existing) {
      if (existing.status === 'VERIFIED') {
        return { status: 'ALREADY_VERIFIED' };
      }

      // If pending or unsubscribed, we rotate verification token and resend
      const rawToken = crypto.randomUUID();
      const tokenHash = hashToken(rawToken);

      await this.subscriberRepo.update(existing.id, {
        verificationToken: tokenHash,
        status: 'PENDING',
        createdAt: new Date(), // Reset creation date to restart 24h expiration timer!
      });

      // Send verification link out-of-band via NotificationQueue
      NotificationQueue.push(async () => {
        await NotificationQueue.getService().notifyVerification(email, org.name, rawToken);
      });

      return { status: 'RESENT' };
    }

    // New subscription
    const rawToken = crypto.randomUUID();
    const tokenHash = hashToken(rawToken);

    await this.subscriberRepo.create(orgId, email, tokenHash);

    NotificationQueue.push(async () => {
      await NotificationQueue.getService().notifyVerification(email, org.name, rawToken);
    });

    return { status: 'CREATED' };
  }

  /**
   * Verify double opt-in subscription using raw token string.
   */
  async verify(rawToken: string): Promise<Subscriber> {
    const tokenHash = hashToken(rawToken);
    const subscriber = await this.subscriberRepo.findByTokenHash(tokenHash);

    if (!subscriber) {
      throw new BusinessValidationError('Invalid or missing subscription verification token.');
    }

    // Check expiration (24 hours expiry window)
    const expiryLimit = 24 * 60 * 60 * 1000;
    const isExpired = Date.now() - subscriber.createdAt.getTime() > expiryLimit;

    if (isExpired) {
      throw new BusinessValidationError(
        'The verification link has expired. Please submit a new subscription request.'
      );
    }

    if (subscriber.status === 'VERIFIED') {
      return subscriber;
    }

    // Update status to VERIFIED
    const updated = await this.subscriberRepo.update(subscriber.id, {
      status: 'VERIFIED',
      verifiedAt: new Date(),
    });

    return updated;
  }

  /**
   * Unsubscribe from organization alerts using raw token string.
   */
  async unsubscribe(rawToken: string): Promise<Subscriber> {
    const tokenHash = hashToken(rawToken);
    const subscriber = await this.subscriberRepo.findByTokenHash(tokenHash);

    if (!subscriber) {
      throw new BusinessValidationError('Invalid unsubscribe request token.');
    }

    if (subscriber.status === 'UNSUBSCRIBED') {
      return subscriber;
    }

    const updated = await this.subscriberRepo.update(subscriber.id, {
      status: 'UNSUBSCRIBED',
    });

    return updated;
  }

  /**
   * Resend subscription verification email from dashboard.
   */
  async resendVerification(subscriberId: string, actorId: string): Promise<void> {
    const sub = await this.subscriberRepo.findById(subscriberId);
    if (!sub) {
      throw new BusinessValidationError('Subscriber not found.');
    }

    if (sub.status === 'VERIFIED') {
      throw new BusinessValidationError(
        'This subscriber has already verified their email address.'
      );
    }

    const rawToken = crypto.randomUUID();
    const tokenHash = hashToken(rawToken);

    await this.subscriberRepo.update(sub.id, {
      verificationToken: tokenHash,
      status: 'PENDING',
      createdAt: new Date(), // Reset timer
    });

    const org = await db.organization.findUnique({
      where: { id: sub.orgId },
    });
    if (!org) throw new Error('Organization link missing.');

    NotificationQueue.push(async () => {
      await NotificationQueue.getService().notifyVerification(sub.email, org.name, rawToken);
    });

    // Write audit log
    await db.auditLog.create({
      data: {
        orgId: sub.orgId,
        userId: actorId,
        action: 'SUBSCRIBER_RESEND_VERIFY',
        entityType: 'Subscriber',
        entityId: sub.id,
        message: `Resent verification link to ${sub.email}`,
      },
    });
  }

  /**
   * Delete subscription record completely (Admin action)
   */
  async removeSubscription(subscriberId: string, actorId: string): Promise<Subscriber> {
    const sub = await this.subscriberRepo.findById(subscriberId);
    if (!sub) {
      throw new BusinessValidationError('Subscriber not found.');
    }

    const deleted = await this.subscriberRepo.delete(subscriberId);

    // Audit Log
    await db.auditLog.create({
      data: {
        orgId: sub.orgId,
        userId: actorId,
        action: 'SUBSCRIBER_DELETE',
        entityType: 'Subscriber',
        entityId: subscriberId,
        oldData: JSON.stringify(sub),
        message: `Deleted subscriber ${sub.email}`,
      },
    });

    return deleted;
  }
}
export const subscriberService = new SubscriberService();
