# 0001. Strict TypeScript with a Vite build

**Status:** accepted, 2026-11-28

## Context
Tracy is one inline-script HTML page. Agents will make most future changes, and an untyped page with no tests gives them no feedback when they break something.

## Decision
Use TypeScript in `strict` mode, built with Vite, with Vitest for tests and typescript-eslint (`strictTypeChecked`) for lint. `no-explicit-any`, `ts-ignore` and non-null assertions are errors. GitHub Actions runs typecheck, lint, test and build on every push and PR. Vercel builds with `npm run build` and serves `dist/`.

## Rejected options
- **Plain JS modules plus node:test, no build:** less tooling, but no type checks for agents.
- **Keep one inline file:** nothing to test or guard.

## Consequences
- Deploys now depend on a build. A broken build stops the deploy instead of shipping a broken page.
- Contributors need Node 20+.
