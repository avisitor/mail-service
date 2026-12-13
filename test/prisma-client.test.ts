import { describe, it, expect, vi, afterEach } from 'vitest';

describe('Prisma client configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('disables Prisma for non-MySQL database URLs', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://user:pass@localhost:5432/db');
    vi.resetModules();

    const { isPrismaDisabled, getPrisma } = await import('../src/db/prisma.js');

    expect(isPrismaDisabled()).toBe(true);
    expect(() => getPrisma()).toThrow(/Prisma disabled/);
  });
});
