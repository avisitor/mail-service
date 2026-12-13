# Prisma 5 -> 7 Upgrade Design

**Date:** 2026-12-13

## Intent

Move `mail-service` off Prisma 5.22.0 (unsupported, late-2024 native query engine)
to Prisma ORM 7.10.1, using the v7-native Rust-free client, so the native
Node-API engine that aborted the test run can no longer be loaded.

## Goals

- `prisma` and `@prisma/client` at `^7.10.1`, pinned to 7.
- Generated client from the `prisma-client` generator into `prisma/generated/client`.
- `prisma.config.ts` at repo root supplies the datasource URL explicitly (v7 no
  longer auto-loads `.env` in the CLI).
- MySQL access through `@prisma/adapter-mariadb` + the `mariadb` driver.
- Existing public surface preserved: `isPrismaDisabled()` and `getPrisma()` in
  `src/db/prisma.ts` keep their names and behaviour.
- All 406 tests still pass; `tsc --noEmit` clean; schema unchanged.

## Non-goals

- No Prisma 8 (still an RC; npm `latest` would install a CLI that cannot read
  `schema.prisma`).
- No schema, data, or migration changes.
- No change to the `pool: 'forks'` Vitest fix already applied.

## Constraints

- Node v26.8.1 satisfies v7's floor (`^20.19 || ^22.12 || >=24`).
- TypeScript 5.4+ satisfies v7's floor; repo has 5.4.5.
- Repo is ESM (`"type": "module"`), `tsconfig` uses `module`/`moduleResolution: NodeNext`.
- `DATABASE_URL` is `mysql://user:pass@host:port/db`; credentials must never be
  logged or committed.

## Approaches

1. **Version bump, keep `prisma-client-js`.** Small diff but retains the native
   engine that caused the abort. Rejected.
2. **v7-native client + driver adapter (chosen).** Removes the native engine,
   matches Prisma's supported path, and is what a later v8 move builds on.
   Costs: generator/output/import changes, a new config file, adapter wiring.

## Decisions made here

- Generated client path: `prisma/generated/client`, ignored by git.
- `prisma.config.ts` loads `.env` via `dotenv/config` and uses `env("DATABASE_URL")`.
- `src/db/prisma.ts` parses `DATABASE_URL` with `new URL()` into the adapter
  config; keeps the existing "Prisma disabled" guard for non-`mysql://` URLs.
- `scripts/create-test-data.js` (plain ESM) builds its own adapter from
  `DATABASE_URL` using the same mapping; a short comment points at
  `src/db/prisma.ts` as the canonical copy.
- Add a `postinstall: "prisma generate"` script so clones/CI always have the
  generated client, since it is not committed.

## Remaining verification

- `npm run prisma:generate`, `npx prisma validate`, `npx prisma migrate status`.
- `npm run validate:ts` and `tests/run-tests.sh` (406 tests).
