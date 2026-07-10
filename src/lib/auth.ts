import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { env } from '../config/env';
import { AuthService } from '../server/services/AuthService';
import { loginSchema } from '../features/auth/schemas/login.schema';

const authService = new AuthService();

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours session duration
  },
  secret: env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, req) {
        if (!credentials) {
          return null;
        }

        // Validate structure using Zod
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const socketReq = req as { socket?: { remoteAddress?: string } };
        const ipAddress =
          (req?.headers?.['x-forwarded-for'] as string) || socketReq?.socket?.remoteAddress;
        const userAgent = req?.headers?.['user-agent'] as string;

        try {
          const sessionPayload = await authService.validateCredentials(
            parsed.data.email,
            parsed.data.password,
            {
              ipAddress,
              userAgent,
              correlationId: req?.headers?.['x-request-id'] as string,
            }
          );

          // Return enriched user object for NextAuth JWT mapping
          return {
            id: sessionPayload.userId,
            email: sessionPayload.email,
            name: sessionPayload.name,
            image: sessionPayload.image,
            organizationId: sessionPayload.organizationId,
            workspaceId: sessionPayload.workspaceId,
            role: sessionPayload.role,
          };
        } catch (error) {
          // Returning null triggers the default NextAuth invalid credentials handler view page redirection
          return null;
        }
      },
    }),
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.userId = user.id;
        token.organizationId = user.organizationId;
        token.workspaceId = user.workspaceId;
        token.role = user.role;
      }

      // Resolve database context dynamically for OAuth (Google) users by email
      if (token.email && !token.organizationId) {
        const authService = new AuthService();
        const payload = await authService.getSessionPayloadByEmail(token.email);
        if (payload) {
          token.userId = payload.userId;
          token.organizationId = payload.organizationId;
          token.workspaceId = payload.workspaceId;
          token.role = payload.role;
          if (payload.name) token.name = payload.name;
        }
      }

      // Log session refresh events
      if (trigger === 'update') {
        const authService = new AuthService();
        await authService.logAuthEvent({
          userId: (token.userId as string) || 'system',
          orgId: (token.organizationId as string) || null,
          action: 'SESSION_REFRESH',
          message: `Refreshed session status for user id: ${token.userId}`,
        });
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.userId as string;
        session.user.organizationId = token.organizationId as string | null;
        session.user.workspaceId = token.workspaceId as string | null;
        session.user.role = token.role as string | null;
      }
      return session;
    },
  },
};
