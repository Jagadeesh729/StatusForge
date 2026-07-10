import { Maintenance, Prisma } from '@prisma/client';

export interface IMaintenanceRepository {
  findActiveAndUpcomingByOrgSlug(_orgSlug: string): Promise<Maintenance[]>;
  findPastByOrgSlug(_orgSlug: string, _limit: number, _offset: number): Promise<Maintenance[]>;

  // Milestone 4 CRUD
  findById(_id: string): Promise<Maintenance | null>;
  create(
    _data: Prisma.MaintenanceCreateInput,
    _tx?: Prisma.TransactionClient
  ): Promise<Maintenance>;
  update(
    _id: string,
    _data: Prisma.MaintenanceUpdateInput,
    _tx?: Prisma.TransactionClient
  ): Promise<Maintenance>;
  delete(_id: string, _tx?: Prisma.TransactionClient): Promise<Maintenance>;
}
