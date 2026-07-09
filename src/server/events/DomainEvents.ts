import { revalidateTag } from 'next/cache';
import { db } from '../../lib/db';
import { prismaSubscriberRepository } from '../repositories/PrismaSubscriberRepository';
import { NotificationQueue } from '../notifications/NotificationService';

export type DomainEventType =
  | 'SERVICE_UPDATED'
  | 'INCIDENT_CREATED'
  | 'INCIDENT_UPDATED'
  | 'INCIDENT_RESOLVED'
  | 'MAINTENANCE_SCHEDULED'
  | 'MAINTENANCE_UPDATED'
  | 'MAINTENANCE_COMPLETED';

export interface DomainEvent {
  type: DomainEventType;
  orgId: string;
  orgSlug: string;
  timestamp: Date;
  payload: Record<string, any>;
}

export class DomainEventBus {
  private queue: DomainEvent[] = [];

  /**
   * Queue a domain event to be dispatched later (after transaction commit).
   */
  queueEvent(event: DomainEvent): void {
    this.queue.push(event);
  }

  /**
   * Dispatch all deferred events in the queue, executing side effects and purging caches.
   */
  async dispatch(): Promise<void> {
    const eventsToProcess = [...this.queue];
    this.queue = []; // Clear the queue first to prevent double dispatch

    for (const event of eventsToProcess) {
      try {
        const slug = event.orgSlug.toLowerCase();
        
        // Dynamic Next.js Cache Invalidation matching fine-grained tags
        switch (event.type) {
          case 'SERVICE_UPDATED':
            revalidateTag(`org:${slug}:services`);
            revalidateTag(`org:${slug}:dashboard`);
            break;
            
          case 'INCIDENT_CREATED':
          case 'INCIDENT_UPDATED':
          case 'INCIDENT_RESOLVED':
            revalidateTag(`org:${slug}:incidents`);
            revalidateTag(`org:${slug}:services`); // incident updates modify overall service states
            revalidateTag(`org:${slug}:dashboard`);
            break;
            
          case 'MAINTENANCE_SCHEDULED':
          case 'MAINTENANCE_UPDATED':
          case 'MAINTENANCE_COMPLETED':
            revalidateTag(`org:${slug}:maintenance`);
            revalidateTag(`org:${slug}:dashboard`);
            break;
        }

        // Notification Alerts logic: notify verified subscribers out-of-band
        const orgId = event.orgId;
        const orgSlug = event.orgSlug;
        const type = event.type;
        const payload = event.payload;

        if (
          type === 'INCIDENT_CREATED' ||
          type === 'INCIDENT_UPDATED' ||
          type === 'INCIDENT_RESOLVED' ||
          type === 'MAINTENANCE_SCHEDULED'
        ) {
          NotificationQueue.push(async () => {
            const subscribers = await prismaSubscriberRepository.findVerifiedByOrgId(orgId);
            if (subscribers.length === 0) return;

            const org = await db.organization.findUnique({ where: { id: orgId } });
            const orgName = org?.name || orgSlug;
            const service = NotificationQueue.getService();

            for (const sub of subscribers) {
              if (type === 'MAINTENANCE_SCHEDULED' && payload.maintenanceId) {
                const maint = await db.maintenance.findUnique({ where: { id: payload.maintenanceId } });
                if (maint) {
                  await service.notifyMaintenance(
                    sub.email,
                    orgName,
                    maint.title,
                    maint.status,
                    maint.scheduledStart,
                    maint.scheduledEnd
                  );
                }
              } else if (payload.incidentId) {
                const inc = await db.incident.findUnique({ where: { id: payload.incidentId } });
                if (inc) {
                  await service.notifyIncident(
                    sub.email,
                    orgName,
                    inc.title,
                    inc.status,
                    inc.severity
                  );
                }
              }
            }
          });
        }
        
      } catch (err) {
        console.error(`Failed to process domain event of type ${event.type}:`, err);
      }
    }
  }

  /**
   * Clears the queue without executing side effects (useful on rollbacks).
   */
  clear(): void {
    this.queue = [];
  }
}
