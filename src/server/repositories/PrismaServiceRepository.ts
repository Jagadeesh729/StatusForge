import { Service, Prisma } from '@prisma/client';
import { db } from '../../lib/db';
import { IServiceRepository } from './IServiceRepository';

export class PrismaServiceRepository implements IServiceRepository {
  private getClient(tx?: Prisma.TransactionClient) {
    return tx || db;
  }

  async findManyByOrgSlug(orgSlug: string): Promise<Service[]> {
    return db.service.findMany({
      where: {
        organization: {
          slug: orgSlug.toLowerCase(),
        },
        deletedAt: null,
      },
      orderBy: {
        orderIndex: 'asc',
      },
    });
  }

  async findById(id: string, tx?: Prisma.TransactionClient): Promise<Service | null> {
    return this.getClient(tx).service.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  async findOrgBySlug(orgSlug: string): Promise<{ name: string; slug: string } | null> {
    return db.organization.findFirst({
      where: {
        slug: orgSlug.toLowerCase(),
      },
      select: {
        name: true,
        slug: true,
      },
    });
  }

  // Milestone 4 implementations
  async findManyByOrgId(orgId: string): Promise<Service[]> {
    return db.service.findMany({
      where: {
        orgId: orgId,
        deletedAt: null,
      },
      orderBy: {
        orderIndex: 'asc',
      },
    });
  }

  async findByNameAndOrgId(name: string, orgId: string): Promise<Service | null> {
    return db.service.findFirst({
      where: {
        name,
        orgId: orgId,
        deletedAt: null,
      },
    });
  }

  async create(data: Prisma.ServiceCreateInput, tx?: Prisma.TransactionClient): Promise<Service> {
    return this.getClient(tx).service.create({
      data,
    });
  }

  async update(
    id: string,
    data: Prisma.ServiceUpdateInput,
    tx?: Prisma.TransactionClient
  ): Promise<Service> {
    return this.getClient(tx).service.update({
      where: { id },
      data,
    });
  }

  async delete(id: string, tx?: Prisma.TransactionClient): Promise<Service> {
    // Soft delete is standard for high integrity service metrics tracking
    return this.getClient(tx).service.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async reorder(
    serviceOrders: { id: string; orderIndex: number }[],
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const client = this.getClient(tx);
    for (const order of serviceOrders) {
      await client.service.update({
        where: { id: order.id },
        data: { orderIndex: order.orderIndex },
      });
    }
  }
}
