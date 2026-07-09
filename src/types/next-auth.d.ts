/* eslint-disable no-unused-vars */
import { DefaultSession, DefaultUser } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      organizationId: string | null;
      workspaceId: string | null;
      role: string | null;
    } & DefaultSession['user'];
  }

  interface User extends DefaultUser {
    organizationId: string | null;
    workspaceId: string | null;
    role: string | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId: string;
    organizationId: string | null;
    workspaceId: string | null;
    role: string | null;
  }
}
