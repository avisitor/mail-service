# Prisma 7 Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Prisma 5.22.0 with the pinned v7.10.1 Rust-free client and a MariaDB driver adapter, keeping the app API and all 406 tests intact.

**Architecture:** The `prisma-client` generator emits a client into `prisma/generated/client` (gitignored, regenerated on postinstall). `prisma.config.ts` supplies the datasource URL to the CLI. Application code imports the generated client and passes a `PrismaMariaDb` adapter built from `DATABASE_URL`; the existing `getPrisma()`/`isPrismaDisabled()` surface is unchanged.

**Tech Stack:** Prisma ORM 7.10.1, `@prisma/adapter-mariadb` 7.10.1, `mariadb` 3.5.5, TypeScript 5.4, Vitest 1.6, Node 26.

**Spec:** `docs/superpowers/specs/2026-12-13-prisma-7-upgrade-design.md`

## Global Constraints

- Pin `prisma` and `@prisma/client` to `^7.10.1` (never bare `latest`).
- No schema, migration, data, or Vitest-config changes.
- Never print or commit `DATABASE_URL` credentials.
- Generated client lives at `prisma/generated/client` and is gitignored.

## Review Focus

- Non-`mysql://` `DATABASE_URL`: `isPrismaDisabled()` must still return true and `getPrisma()` must still throw — pinned by the focused env test in Task 2.
- Connection URL with `host`/`port`/`user`/`password`/`db` and no query string: adapter must connect — pinned by `tests/run-tests.sh` in Task 3.
- Fresh clone with no generated client: `postinstall` must generate it — pinned by the clean generate check in Task 1.
- CLI without a shell-loaded `.env`: `prisma.config.ts` must resolve `DATABASE_URL` — pinned by `npx prisma validate` in Task 1.
- Existing DB schema vs `schema.prisma`: must remain in sync — pinned by `prisma migrate status` in Task 3.

---

### Task 1: Dependencies, generator, CLI config

**Files:**
- Modify: `package.json`
- Modify: `prisma/schema.prisma` (generator block only)
- Create: `prisma.config.ts`
- Modify: `.gitignore`

**Interfaces:**
- Produces: generated client at `prisma/generated/client` exporting `PrismaClient`.

- [ ] **Step 1: Pin packages**

In `package.json`, set `@prisma/client` to `^7.10.1`, move `prisma` to devDependencies at `^7.10.1`, add `@prisma/adapter-mariadb` at `^7.10.1` and `mariadb` at `^3.5.5` to dependencies, and add `"postinstall": "prisma generate"`. Keep `prisma:generate` and `prisma:migrate` scripts unchanged.

- [ ] **Step 2: Switch the generator**

In `prisma/schema.prisma`, replace the `generator client` block with `provider = "prisma-client"` and `output = "./generated/client"`. Leave the datasource block and every model untouched.

- [ ] **Step 3: Add CLI config**

Create `prisma.config.ts` at the repo root importing `dotenv/config` and `defineConfig, env` from `prisma/config`, with `schema: "prisma/schema.prisma"` and `datasource: { url: env("DATABASE_URL") }`.

- [ ] **Step 4: Ignore the generated client**

Add `prisma/generated/` to `.gitignore` under the existing `# Prisma / DB` section.

- [ ] **Step 5: Install and generate**

Run `npm install` (accept the postinstall generate). Then run `npx prisma generate` and `npx prisma validate`. Expected: client written to `prisma/generated/client`; `validate` reports the schema is valid.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json prisma/schema.prisma prisma.config.ts .gitignore
git commit -m "chore: pin Prisma 7 and generate the Rust-free client"
```

### Task 2: Rewire client construction

**Files:**
- Modify: `src/db/prisma.ts`
- Modify: `scripts/create-test-data.js`
- Test: `test/prisma-client.test.ts`

**Interfaces:**
- Consumes: `PrismaClient` from `../prisma/generated/client` and `PrismaMariaDb` from `@prisma/adapter-mariadb`.
- Produces: unchanged `isPrismaDisabled(): boolean` and `getPrisma(): PrismaClient`.

- [ ] **Step 1: Write the failing test**

Create `test/prisma-client.test.ts` using `vi.resetModules()` and `vi.stubEnv("DATABASE_URL", ...)` then a dynamic `import("../src/db/prisma.js")` to assert: with `postgresql://...` the module exports `isPrismaDisabled() === true` and `getPrisma()` throws `/Prisma disabled/`.

- [ ] **Step 2: Run it to verify it fails for the expected reason**

Run `npx vitest run test/prisma-client.test.ts`. Expected: FAIL on module resolution / import of `@prisma/client` (before the rewire) or on the disabled-branch assertion.

- [ ] **Step 3: Rewire `src/db/prisma.ts`**

Import `PrismaClient` from `../prisma/generated/client.js` and `PrismaMariaDb` from `@prisma/adapter-mariadb`. Keep the `prismaDisabled` guard and the `prisma` singleton exactly as they are. In `getPrisma()`, construct the adapter from `new URL(rawUrl)` — host, port (default 3306), username, password, and pathname (stripped leading `/`) — then `new PrismaClient({ adapter })`.

- [ ] **Step 4: Rewire the maintenance script**

In `scripts/create-test-data.js`, import `PrismaClient` from `../prisma/generated/client/client.js` and `PrismaMariaDb`, build the same adapter from `process.env.DATABASE_URL`, and pass it to `new PrismaClient({ adapter })`. Add a one-line comment that `src/db/prisma.ts` is the canonical client setup.

- [ ] **Step 5: Verify the focused test and types**

Run `npx vitest run test/prisma-client.test.ts` and `npm run validate:ts`. Expected: PASS for both; `validate:ts` reports no type errors.

- [ ] **Step 6: Commit**

```bash
git add src/db/prisma.ts scripts/create-test-data.js test/prisma-client.test.ts
git commit -m "refactor: use Prisma 7 generated client and MariaDB adapter"
```

### Task 3: Full verification

**Files:**
- No code changes expected; update `README.md` and docs only if a command changed.

**Interfaces:**
- Consumes: the client produced by Tasks 1-2.

- [ ] **Step 1: Check schema/database consistency**

Run `npx prisma migrate status`. Expected: schema and migrations in sync; no drift reported.

- [ ] **Step 2: Run the full suite**

Run `tests/run-tests.sh`. Expected: `Total: 406`, `Failed: 0`, `Errors: 0`, `Skipped: 0`, exit 0, no native panic in `tests/reports/latest.json`'s console log.

- [ ] **Step 3: Confirm no legacy imports remain**

Run `grep -rn "@prisma/client\|prisma-client-js" src test tests scripts prisma package.json --include='*.ts' --include='*.js' --include='*.prisma' --include='*.json'`. Expected: no matches.

- [ ] **Step 4: Commit any doc fixes**

```bash
git add -A README.md docs/superpowers
git commit -m "docs: record Prisma 7 upgrade"
```

## Self-review

- Spec goals covered by Tasks 1-3; constraints respected (pinned versions, no schema/Vitest changes).
- Review Focus items map to Task 1 Steps 4-5, Task 2 Steps 1/5, and Task 3 Steps 1-2.
- Interfaces match: `getPrisma()`/`isPrismaDisabled()` unchanged across tasks.
