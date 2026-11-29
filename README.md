# tracy-core

🧠 Tracy Core – AI-powered assistant built for accessibility, ADHD workflow, and real-time voice interaction. Designed to grow from personal tool to global support system.

## Tracy Capture

Press the mic and say one task, or type it in the type box. Each utterance or typed task becomes
one task on a task list saved in this browser.

- Filler at the start ("remind me to", "I need to", "add", …) is trimmed.
- Tap a task, or press Space or Enter on it, to mark it done. It stays on the task list, crossed out.
- Remove a task and you have 5 seconds to undo.
- No mic, or mic blocked? The type box always works, and Tracy says what went wrong in plain words.
- Works with a keyboard alone and announces captures, removals and errors to screen readers.

The task list lives in this browser's `localStorage` under `tracy.tasks.v1`. It doesn't sync
between devices, and clearing site data erases it.

## Develop

Needs Node 22.12 or newer (Vitest 5 needs it; CI uses Node 22).

```sh
npm install
npm run dev        # local server
npm run typecheck
npm run lint
npm test
npm run build      # outputs dist/
```

CI (`.github/workflows/ci.yml`) runs the glossary check, typecheck, lint, test and build on every
push and pull request. Vercel builds with `npm run build` and serves `dist/`.

## Docs

- Spec: [specs/tracy-capture.spec.md](specs/tracy-capture.spec.md)
- Glossary: [docs/glossary.md](docs/glossary.md), one word per idea
- Decisions: [docs/adr/](docs/adr/)
- Standards: [codingstandards.md](codingstandards.md)
