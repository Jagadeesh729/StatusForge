import { Subscriber } from '@prisma/client';
import { db } from '../../lib/db';
import { ISubscriberRepository } from './ISubscriberRepository';

export class PrismaSubscriberRepository implements ISubscriberRepository {
  async findById(id: string): Promise<Subscriber | null> {
    return db.subscriber.findUnique({
      where: { id },
    });
  }

  async findByEmailAndOrgId(email: string, orgId: string): Promise<Subscriber | null> {
    return db.subscriber.findUnique({
      where: {
        email_orgId: {
          email,
          orgId,
        },
      },
    });
  }

  async findByTokenHash(tokenHash: string): Promise<Subscriber | null> {
    return db.subscriber.findUnique({
      where: {
        verificationToken: tokenHash,
      },
    });
  }

  async create(orgId: string, email: string, tokenHash: string): Promise<Subscriber> {
    return db.subscriber.create({
      data: {
        orgId,
        email,
        verificationToken: tokenHash,
        status: 'PENDING',
      },
    });
  }

  async update(id: string, data: Partial<Subscriber>): Promise<Subscriber> {
    return db.subscriber.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Subscriber> {
    return db.subscriber.delete({
      where: { id },
    });
  }

  async findManyByOrgId(
    orgId: string,
    search?: string,
    status?: string,
    limit?: number,
    offset?: number
  ): Promise<Subscriber[]> {
    return db.subscriber.findMany({
      where: {
        orgId,
        ...(status ? { status: status as any } : {}),
        ...(search ? { email: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: {
        createdAt: 'desc',
      },
      ...(limit !== undefined ? { take: limit } : {}),
      ...(offset !== undefined ? { skip: offset } : {}),
    });
  }

  async countByOrgId(orgId: string, search?: string, status?: string): Promise<number> {
    return db.subscriber.count({
      where: {
        orgId,
        ...(status ? { status: status as any } : {}),
        ...(search ? { email: { contains: search, mode: 'insensitive' } } : {}),
      },
    });
  }

  async findVerifiedByOrgId(orgId: string): Promise<Subscriber[]> {
    return db.subscriber.findMany({
      where: {
        orgId,
        status: 'VERIFIED',
      },
    });
  }
}
export const prismaSubscriberRepository = new PrismaSubscriberRepository();
