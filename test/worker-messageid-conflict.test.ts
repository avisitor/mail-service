import { describe, it, expect } from 'vitest';
import { isMessageIdConflict } from '../src/modules/worker/service.js';

describe('messageId conflict detection', () => {
  it('recognizes Prisma 7 driver-adapter P2002 errors without meta.target', () => {
    const error = Object.assign(new Error('Unique constraint failed on the constraint: `messageId`'), {
      code: 'P2002',
      meta: { modelName: 'Maillog', driverAdapterError: new Error('UniqueConstraintViolation') }
    });

    expect(isMessageIdConflict(error)).toBe(true);
  });

  it('rejects non-conflict errors', () => {
    expect(isMessageIdConflict({ code: 'P2002', message: 'Unique constraint failed on other_field' })).toBe(false);
    expect(isMessageIdConflict({ code: 'P2025', message: 'Record not found' })).toBe(false);
  });
});
