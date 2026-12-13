import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../../prisma/generated/client/client.js';

// Soft MySQL validation: if not mysql:// we mark Prisma disabled instead of throwing.
const rawUrl = process.env.DATABASE_URL || '';
let prismaDisabled = false;
if (!/^mysql:\/\//i.test(rawUrl)) {
  prismaDisabled = true;
}

let prisma: PrismaClient | undefined;

export function isPrismaDisabled() { return prismaDisabled; }

export function createAdapter(url: string): PrismaMariaDb {
  return new PrismaMariaDb(url);
}

export function getPrisma(): PrismaClient {
  if (prismaDisabled) {
    throw new Error('Prisma disabled (DATABASE_URL must start with mysql://)');
  }
  if (!prisma) {
    // Pass the URL through: the adapter rewrites mysql:// to mariadb:// and lets
    // the driver parse every query parameter (TLS, pool size, timeouts, socket).
    prisma = new PrismaClient({ adapter: createAdapter(rawUrl) });
  }
  return prisma;
}

export type { PrismaClient };
