# Tracy glossary

One word per idea in UI text, code identifiers, tests, commits, PRs and agent prompts.

| Term | Definition | Banned synonyms |
|---|---|---|
| **Capture** | Turning one utterance or one typed entry into exactly one task. Code: `captureTask(text)`. | add item, log, record, note |
| **Utterance** | The text a single press of the mic produced (the final speech recognition result). | transcript, speech, voice input |
| **Task** | One thing to do: `{ id, text, done, createdAt }`. | todo, item, reminder, note, entry |
| **Task list** | The ordered collection of tasks saved in this browser. Code: `TaskList`. | list, todos, inbox, backlog |
| **Done** | A task the user marked finished. It stays on the list, crossed out. | complete(d), checked, finished, closed |
| **Remove** | Take a task off the task list, with a short window to undo. | delete, clear, trash, discard |
| **Filler** | Lead-in words trimmed from the start of an utterance ("remind me to", "I need to", "add"). | prefix, noise, stop words |
| **Mic** | The speech input control and its state: `idle`, `listening`, `unavailable`, `blocked`. | microphone button, recorder, voice button |
| **Type box** | The always-visible text field that captures a task without the mic. | input, text field, fallback |
