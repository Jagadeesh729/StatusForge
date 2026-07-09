import { User, Membership, Organization, Workspace } from '@prisma/client';

export type UserWithRelations = User & {
  memberships: (Membership & {
    organization: Organization & {
      workspaces: Workspace[];
    };
  })[];
};

export interface IUserRepository {
  findByEmail(_email: string): Promise<User | null>;
  findById(_id: string): Promise<UserWithRelations | null>;
  updateEmailVerified(_id: string, _date: Date): Promise<User>;
}
