import { Incident, IncidentUpdate, IncidentAffectedService, Service, Prisma } from '@prisma/client';

export type IncidentWithUpdatesAndServices = Incident & {
  updates: IncidentUpdate[];
  affectedServices: (IncidentAffectedService & {
    service: Service;
  })[];
};

export interface IIncidentRepository {
  findActiveByOrgSlug(_orgSlug: string): Promise<IncidentWithUpdatesAndServices[]>;
  findHistoricalByOrgSlug(
    _orgSlug: string,
    _limit: number,
    _offset: number
  ): Promise<IncidentWithUpdatesAndServices[]>;
  countHistoricalByOrgSlug(_orgSlug: string): Promise<number>;

  // Milestone 4 CRUD
  findById(_id: string): Promise<IncidentWithUpdatesAndServices | null>;
  countActiveByServiceId(_serviceId: string): Promise<number>;
  create(
    _data: Prisma.IncidentCreateInput,
    _updateMessage: string,
    _affectedServiceIds: string[],
    _authorId: string,
    _tx?: Prisma.TransactionClient
  ): Promise<IncidentWithUpdatesAndServices>;
  update(
    _id: string,
    _data: Prisma.IncidentUpdateInput,
    _tx?: Prisma.TransactionClient
  ): Promise<IncidentWithUpdatesAndServices>;
  addUpdate(
    _incidentId: string,
    _status: string,
    _message: string,
    _authorId: string,
    _tx?: Prisma.TransactionClient
  ): Promise<IncidentUpdate>;
}
