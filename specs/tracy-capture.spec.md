# Tracy Capture

**Path:** direct (~138k tokens est., 1 ticket) · **Doors:** none one-way; see ADR 0001, 0002

## Goal
Each utterance, or each type box entry, is captured as one task on a task list saved in this browser. Tasks can be marked done or removed with undo. Tracy stays usable when the mic is unavailable or blocked. The code is strict TypeScript, tested from the outside, and checked in CI.

## Acceptance
1. `captureTask(text)` trims whitespace and leading filler (case-insensitive: "remind me to", "i need to", "i have to", "don't forget to", "add", "todo"), capitalises the first letter, and returns `null` for empty or filler-only text. *Test: table of inputs and outputs.*
2. `TaskList` exposes only `all()`, `capture(text)`, `toggleDone(id)`, `remove(id)` returning an undo function, and `subscribe(fn)`. Tests touch only this interface.
3. The task list persists under `tracy.tasks.v1`. Reload shows the same tasks in the same order, newest first. *Test: in-memory `TaskStore` fake plus a reload.*
4. Corrupt or wrong-shaped storage is moved to `tracy.tasks.corrupt`, and the app starts empty without throwing. *Test.*
5. Pressing the mic and speaking adds one task from the final utterance. While listening, the button reads "Listening…" and has `aria-pressed="true"`.
6. The type box is always visible. Enter captures a task, and empty or filler-only input does nothing.
7. Tapping a task, or Space/Enter on a focused task, toggles done (crossed out, `aria-checked`).
8. Remove shows "Removed · Undo" for 5 seconds. Undo restores the task in its old position.
9. With no SpeechRecognition support, the mic hides and the page shows "Voice isn't supported in this browser. Type instead." Errors use plain words: `not-allowed` becomes "Mic blocked. Allow it in the address bar.", and `no-speech` becomes "Didn't catch that. Try again."
10. A live region announces captures, removals and errors to screen readers. Targets are at least 44px. Works keyboard-only.
11. `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` all pass locally and in GitHub Actions on push and PR.
12. Vercel builds from `dist/`, and the live URL still loads the app.

## Out of scope
Due dates and times · voice commands · Tracy speaking back · sync or accounts · editing task text · reordering.

## Interfaces (deep modules)
- `src/tasks.ts`: `captureTask`, `TaskList`, `Task` (pure, no DOM)
- `src/store.ts`: `TaskStore` interface, `localTaskStore`, `memoryTaskStore`
- `src/mic.ts`: `createMic(onUtterance, onState)` wraps SpeechRecognition, `MicState`
- `src/main.ts`: DOM wiring only, with no logic worth testing

## Standards (codingstandards.md seed)
- Use glossary terms only (docs/glossary.md). Enforced by: a grep check in CI for banned synonyms in `src/`.
- No `any`, `@ts-ignore` or `!`. Enforced by: typescript-eslint strictTypeChecked, as errors.
- Tests import only from a module's public exports. Enforced by: review (judgment, checked by two-axis-review).
