import { Service, Prisma } from '@prisma/client';

export interface IServiceRepository {
  findManyByOrgSlug(_orgSlug: string): Promise<Service[]>;
  findById(_id: string, _tx?: Prisma.TransactionClient): Promise<Service | null>;
  findOrgBySlug(_orgSlug: string): Promise<{ name: string; slug: string } | null>;

  // Milestone 4 mutations & query extensions
  findManyByOrgId(_orgId: string): Promise<Service[]>;
  findByNameAndOrgId(_name: string, _orgId: string): Promise<Service | null>;
  create(_data: Prisma.ServiceCreateInput, _tx?: Prisma.TransactionClient): Promise<Service>;
  update(
    _id: string,
    _data: Prisma.ServiceUpdateInput,
    _tx?: Prisma.TransactionClient
  ): Promise<Service>;
  delete(_id: string, _tx?: Prisma.TransactionClient): Promise<Service>;
  reorder(
    _serviceOrders: { id: string; orderIndex: number }[],
    _tx?: Prisma.TransactionClient
  ): Promise<void>;
}
