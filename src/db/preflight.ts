/**
 * Prisma 7 driver adapters resolve `$connect()` even when the database is
 * unreachable. Probe with a real query instead, and classify the resulting
 * pool/driver errors as initialization failures so the scheduler can stop.
 */
export async function checkDatabase(prisma: { tenant: { count(): Promise<number> } }): Promise<void> {
  await prisma.tenant.count();
}

export function isDatabaseInitError(error: any): boolean {
  const code = error?.code;
  const message = String(error?.message || '');
  return error?.name === 'PrismaClientInitializationError'
    || code === 'P1001'
    || code === 'P2039'
    || /Error validating datasource|pool failed to retrieve a connection|driver adapter/i.test(message);
}
