# Coding standards

Every rule here names the guard that enforces it. A rule with no mechanical guard says so,
and a review checks it. Add a rule when a review comment or an agent mistake should never happen again.

| # | Rule | Enforced by |
|---|---|---|
| 1 | Use glossary terms only ([docs/glossary.md](docs/glossary.md)) in code, UI text, tests, commits and PRs. | CI step `bash scripts/check-glossary.sh` (also `npm run glossary`): a grep for banned synonyms in `src/`. Patterns live in `scripts/glossary-banned.txt`. |
| 2 | No `any`, no `@ts-ignore` / `@ts-expect-error`, no non-null `!`. | typescript-eslint `strictTypeChecked`, with `no-explicit-any`, `ban-ts-comment` and `no-non-null-assertion` set to `error` (`npm run lint`, in CI). |
| 3 | Tests import only from a module's public exports. | Review (judgment, checked by two-axis-review). |
| 4 | TypeScript stays `strict`, with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. | `tsconfig.json`, `npm run typecheck` in CI. |
| 5 | Module boundaries follow the spec: `tasks.ts` is pure (no DOM), `store.ts` owns storage, `mic.ts` owns SpeechRecognition, `main.ts` is DOM wiring only. | Review. |
| 6 | The stored shape under `tracy.tasks.v1` is never changed in place; a new shape needs a `v2` key and a migration (ADR 0002). | Review; `tests/store.test.ts` pins the v1 shape. |

## Glossary check exceptions

A few browser and ARIA names contain banned words and cannot be renamed: `.transcript` on a
SpeechRecognition result (and `readonly transcript` where its type is declared), the `no-speech`
error code, `aria-checked`, the `.delete(...)` method of `Set`/`Map`, and the CSS properties
`list-style` and `align-items`/`justify-items`. Each is allowed by a lookaround on its own line in
`scripts/glossary-banned.txt`. The filler phrase `'todo'` is allowed only as a quoted string.

Known gaps (review covers them for now): the check matches whole words only, so a banned word
inside a camelCase identifier (`deleteTask`) is not caught, and `index.html` and `tests/` are
not scanned. Web API names such as `removeItem` are fine either way.
