import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./test/setup-env.ts', './test/frontend-setup.ts'],
    environment: 'jsdom',
    globals: true,
    testTimeout: 30000,
    // Prisma's native query engine aborts (SIGABRT, "failed to delete napi ref")
    // during node:worker_threads teardown. Child processes are stable; see
    // https://github.com/vitest-dev/vitest/issues/3106
    pool: 'forks',
    include: ['test/**/*.test.ts', 'tests/**/*.test.ts', 'src/**/*.test.ts'],
    exclude: ['test/**/*.disabled.ts', '**/*.disabled.test.ts']
  },
});