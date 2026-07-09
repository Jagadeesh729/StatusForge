import { IncidentUpdate, Prisma } from '@prisma/client';
import { db } from '../../lib/db';
import { IIncidentRepository, IncidentWithUpdatesAndServices } from './IIncidentRepository';

export class PrismaIncidentRepository implements IIncidentRepository {
  private getClient(tx?: Prisma.TransactionClient) {
    return tx || db;
  }

  async findActiveByOrgSlug(orgSlug: string): Promise<IncidentWithUpdatesAndServices[]> {
    return db.incident.findMany({
      where: {
        organization: {
          slug: orgSlug.toLowerCase(),
        },
        status: {
          in: ['INVESTIGATING', 'IDENTIFIED', 'MONITORING'],
        },
        deletedAt: null,
      },
      include: {
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        affectedServices: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findHistoricalByOrgSlug(
    orgSlug: string,
    limit: number,
    offset: number
  ): Promise<IncidentWithUpdatesAndServices[]> {
    return db.incident.findMany({
      where: {
        organization: {
          slug: orgSlug.toLowerCase(),
        },
        status: 'RESOLVED',
        deletedAt: null,
      },
      include: {
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        affectedServices: {
          include: {
            service: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
      skip: offset,
    });
  }

  async countHistoricalByOrgSlug(orgSlug: string): Promise<number> {
    return db.incident.count({
      where: {
        organization: {
          slug: orgSlug.toLowerCase(),
        },
        status: 'RESOLVED',
        deletedAt: null,
      },
    });
  }

  // Milestone 4 implementations
  async findById(id: string): Promise<IncidentWithUpdatesAndServices | null> {
    return db.incident.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        affectedServices: {
          include: {
            service: true,
          },
        },
      },
    });
  }

  async countActiveByServiceId(serviceId: string): Promise<number> {
    return db.incident.count({
      where: {
        affectedServices: {
          some: {
            serviceId,
          },
        },
        status: {
          in: ['INVESTIGATING', 'IDENTIFIED', 'MONITORING'],
        },
        deletedAt: null,
      },
    });
  }

  async create(
    data: Prisma.IncidentCreateInput,
    updateMessage: string,
    affectedServiceIds: string[],
    authorId: string,
    tx?: Prisma.TransactionClient
  ): Promise<IncidentWithUpdatesAndServices> {
    const client = this.getClient(tx);

    // Create incident base record
    const incident = await client.incident.create({
      data,
    });

    // Create initial timeline update message
    await client.incidentUpdate.create({
      data: {
        incidentId: incident.id,
        status: incident.status,
        message: updateMessage,
        authorId,
      },
    });

    // Map affected services list
    for (const serviceId of affectedServiceIds) {
      await client.incidentAffectedService.create({
        data: {
          incidentId: incident.id,
          serviceId,
        },
      });
    }

    // Refetch the enriched payload to return full DTO structure matching ViewModel interface
    const refetched = await client.incident.findFirst({
      where: { id: incident.id },
      include: {
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        affectedServices: {
          include: {
            service: true,
          },
        },
      },
    });

    if (!refetched) {
      throw new Error('Failed to retrieve newly created incident.');
    }

    return refetched;
  }

  async update(
    id: string,
    data: Prisma.IncidentUpdateInput,
    tx?: Prisma.TransactionClient
  ): Promise<IncidentWithUpdatesAndServices> {
    const client = this.getClient(tx);

    await client.incident.update({
      where: { id },
      data,
    });

    const refetched = await client.incident.findFirst({
      where: { id },
      include: {
        updates: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        affectedServices: {
          include: {
            service: true,
          },
        },
      },
    });

    if (!refetched) {
      throw new Error('Failed to retrieve updated incident.');
    }

    return refetched;
  }

  async addUpdate(
    incidentId: string,
    status: string,
    message: string,
    authorId: string,
    tx?: Prisma.TransactionClient
  ): Promise<IncidentUpdate> {
    return this.getClient(tx).incidentUpdate.create({
      data: {
        incidentId,
        status: status as any,
        message,
        authorId,
      },
    });
  }
}
