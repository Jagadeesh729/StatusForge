import { Subscriber } from '@prisma/client';

export interface ISubscriberRepository {
  findById(_id: string): Promise<Subscriber | null>;
  findByEmailAndOrgId(_email: string, _orgId: string): Promise<Subscriber | null>;
  findByTokenHash(_tokenHash: string): Promise<Subscriber | null>;
  create(_orgId: string, _email: string, _tokenHash: string): Promise<Subscriber>;
  update(_id: string, _data: Partial<Subscriber>): Promise<Subscriber>;
  delete(_id: string): Promise<Subscriber>;
  findManyByOrgId(
    _orgId: string,
    _search?: string,
    _status?: string,
    _limit?: number,
    _offset?: number
  ): Promise<Subscriber[]>;
  countByOrgId(_orgId: string, _search?: string, _status?: string): Promise<number>;
  findVerifiedByOrgId(_orgId: string): Promise<Subscriber[]>;
}
