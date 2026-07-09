import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

/**
 * PrismaClient Singleton Pattern
 *
 * In Next.js, live-reloading (hot reloading) during development can instantiate new
 * PrismaClient instances on every code update. This rapidly exhausts the database
 * connection pool limit (e.g., Supabase / Neon connections).
 *
 * Storing the instance inside globalThis preserves the single instance across hot reloads.
 */

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });
};

declare global {
  // eslint-disable-next-line no-var, no-unused-vars
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

const db = globalThis.prismaGlobal ?? prismaClientSingleton();

export { db };

if (env.NODE_ENV !== 'production') {
  globalThis.prismaGlobal = db;
}
