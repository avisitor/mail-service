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

export function getPrisma(): PrismaClient {
  if (prismaDisabled) {
    throw new Error('Prisma disabled (DATABASE_URL must start with mysql://)');
  }
  if (!prisma) {
    const url = new URL(rawUrl);
    const database = decodeURIComponent(url.pathname.slice(1));
    const adapter = new PrismaMariaDb({
      host: url.hostname,
      port: url.port ? Number(url.port) : 3306,
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database
    }, { database });
    prisma = new PrismaClient({ adapter });
  }
  return prisma;
}

export type { PrismaClient };
