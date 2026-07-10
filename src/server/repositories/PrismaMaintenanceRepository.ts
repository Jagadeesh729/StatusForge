import { Maintenance, Prisma } from '@prisma/client';
import { db } from '../../lib/db';
import { IMaintenanceRepository } from './IMaintenanceRepository';

export class PrismaMaintenanceRepository implements IMaintenanceRepository {
  private getClient(tx?: Prisma.TransactionClient) {
    return tx || db;
  }

  async findActiveAndUpcomingByOrgSlug(orgSlug: string): Promise<Maintenance[]> {
    return db.maintenance.findMany({
      where: {
        organization: {
          slug: orgSlug.toLowerCase(),
        },
        status: {
          in: ['SCHEDULED', 'IN_PROGRESS'],
        },
      },
      orderBy: {
        scheduledStart: 'asc',
      },
    });
  }

  async findPastByOrgSlug(orgSlug: string, limit: number, offset: number): Promise<Maintenance[]> {
    return db.maintenance.findMany({
      where: {
        organization: {
          slug: orgSlug.toLowerCase(),
        },
        status: {
          in: ['COMPLETED', 'CANCELLED'],
        },
      },
      orderBy: {
        scheduledStart: 'desc',
      },
      take: limit,
      skip: offset,
    });
  }

  // Milestone 4 implementations
  async findById(id: string): Promise<Maintenance | null> {
    return db.maintenance.findFirst({
      where: { id },
    });
  }

  async create(
    data: Prisma.MaintenanceCreateInput,
    tx?: Prisma.TransactionClient
  ): Promise<Maintenance> {
    return this.getClient(tx).maintenance.create({
      data,
    });
  }

  async update(
    id: string,
    data: Prisma.MaintenanceUpdateInput,
    tx?: Prisma.TransactionClient
  ): Promise<Maintenance> {
    return this.getClient(tx).maintenance.update({
      where: { id },
      data,
    });
  }

  async delete(id: string, tx?: Prisma.TransactionClient): Promise<Maintenance> {
    return this.getClient(tx).maintenance.delete({
      where: { id },
    });
  }
}
