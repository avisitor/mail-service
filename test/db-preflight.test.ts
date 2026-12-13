import { describe, it, expect, vi } from 'vitest';
import { checkDatabase, isDatabaseInitError } from '../src/db/preflight.js';

describe('database preflight', () => {
  it('detects driver-adapter connection failures as init errors', () => {
    expect(isDatabaseInitError({ code: 'P2039', message: 'pool failed to retrieve a connection from pool' })).toBe(true);
    expect(isDatabaseInitError({ code: 'P1001', message: "Can't reach database server" })).toBe(true);
    expect(isDatabaseInitError({ name: 'PrismaClientInitializationError', message: 'bad datasource' })).toBe(true);
    expect(isDatabaseInitError({ code: 'P2002', message: 'Unique constraint failed' })).toBe(false);
  });

  it('uses a real query so an unreachable database fails the preflight', async () => {
    const count = vi.fn().mockResolvedValue(0);
    await checkDatabase({ tenant: { count } } as any);
    expect(count).toHaveBeenCalledOnce();
  });
});
