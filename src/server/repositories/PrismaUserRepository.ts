import { User } from '@prisma/client';
import { db } from '../../lib/db';
import { IUserRepository, UserWithRelations } from './IUserRepository';

export class PrismaUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<User | null> {
    return db.user.findUnique({
      where: {
        email: email.toLowerCase(),
      },
    });
  }

  async findById(id: string): Promise<UserWithRelations | null> {
    return db.user.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            organization: {
              include: {
                workspaces: true,
              },
            },
          },
        },
      },
    });
  }

  async updateEmailVerified(id: string, date: Date): Promise<User> {
    return db.user.update({
      where: { id },
      data: {
        emailVerified: date,
      },
    });
  }
}
