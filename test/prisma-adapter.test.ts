import { describe, it, expect, vi } from 'vitest';

const { adapterSpy } = vi.hoisted(() => ({
  adapterSpy: vi.fn((config: unknown) => ({ config }))
}));
vi.mock('@prisma/adapter-mariadb', () => ({ PrismaMariaDb: adapterSpy }));

import { createAdapter } from '../src/db/prisma.js';

describe('Prisma MariaDB adapter configuration', () => {
  it('forwards the full DATABASE_URL including query parameters', () => {
    const url = 'mysql://u:p%23ss@host:3307/db?connection_limit=5&sslaccept=strict';

    createAdapter(url);

    expect(adapterSpy).toHaveBeenCalledWith(url);
  });
});
