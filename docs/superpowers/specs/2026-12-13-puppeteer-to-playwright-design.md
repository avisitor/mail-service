# Swap Puppeteer for the Playwright library (keep Vitest)

## Intent / why

`mail-service` is the outlier: sibling projects use Playwright against the shared
system Chromium, while this repo pins Puppeteer (which downloads its own Chrome
via `allowScripts`). Replace the browser library without changing the test
harness.

## Goals

- Replace Puppeteer with Playwright's library API in both places that use it.
- Launch the shared `/usr/bin/chromium-browser` (as `mauigis` does).
- Keep Vitest, its reporters, `tests/run-tests.sh`, and `SKIP_E2E` gating intact.
- All tests pass with no change in coverage.

## Non-goals / anti-goals

- No move to the `@playwright/test` runner, `tests/e2e/` layout, or new
  `run-tests.sh` — that remains the separate, larger option 2.
- No change to the mock-page (`page.setContent`) test approach or what is tested.
- No edits to other projects or to `vendor`-style dependencies.

## Constraints

- `vitest.config.ts`: jsdom environment, `setupFiles`, `pool: 'forks'`.
- JSON report pipeline in `tests/run-tests.sh` must keep working unchanged.
- Node ESM project (`"type": "module"`); `development/test-redirect.mjs` is a
  standalone script, not part of the suite.

## Approaches

- **Chosen:** use `playwright-core` (Playwright library API, no bundled browser
  download) with `executablePath: '/usr/bin/chromium-browser'`. Smallest diff and
  no second Chrome install. Using the full `playwright` package instead is an
  equivalent one-line substitution if desired.
- **Deferred:** full `@playwright/test` migration with `playwright.config.ts`,
  `tests/e2e/`, and Playwright's own reporting — better house-style consistency,
  but a larger harness change.

## How it gets made

1. `package.json`: remove `puppeteer` dependency and its `allowScripts` entry;
   add `playwright-core` to devDependencies; run `npm install`.
2. `test/frontend-e2e.test.ts`: import `{ chromium, Browser, Page }` from
   `playwright-core`; `chromium.launch({ headless: true, executablePath:
   '/usr/bin/chromium-browser', args: ['--no-sandbox', '--disable-setuid-sandbox'] })`.
   Translate API calls: `setViewport` → `setViewportSize`, `page.$`/`$$` →
   `page.locator()` (with `.count()` / `.all()`), `type` → `fill`, `click`/`focus`
   → locator methods, `$eval`/element `.evaluate()` → `locator.evaluate()`,
   `waitForSelector` → `locator.waitFor()`, `evaluateOnNewDocument` →
   `addInitScript()`, `networkidle0` → `networkidle`. Keep `expect` from Vitest,
   `describe.skipIf(skipE2E)`, and all test bodies/coverage unchanged.
3. `development/test-redirect.mjs`: same launch swap; replace Playwright's
   missing `devtools: true` with `headless: false` plus
   `--auto-open-devtools-for-tabs`; `evaluateOnNewDocument` → `addInitScript`;
   `networkidle0` → `networkidle`.
4. Verify: `npm test`, then `tests/run-tests.sh` (confirm JSON report shape),
   and `npx tsc --noEmit`.

## Left to the builder

Nothing significant; follow the mapping above and keep changes mechanical.
