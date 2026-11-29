# 0002. Task list lives in this browser's localStorage

**Status:** accepted, 2026-11-28

## Context
Capture needs to persist tasks. Tracy has no backend, no accounts and no keys, and it stays a free static site.

## Decision
Store the task list in `localStorage` under the versioned key `tracy.tasks.v1`, as JSON `{ version: 1, tasks: Task[] }`. Unreadable or wrong-shaped data is set aside under `tracy.tasks.corrupt` and Tracy starts with an empty list. It never throws. Storage is behind the `TaskStore` interface, so sync can replace it later without touching the UI.

## Rejected options
- **Synced backend (Supabase, homelab via Tailscale):** needs sign-in, secrets and a server. That's a one-way door, deferred until sync is actually wanted.
- **IndexedDB:** more than a small list needs.

## Consequences
- Tasks don't move between devices or browsers, and clearing site data erases them.
- Changing the stored shape later needs a `v2` key and a migration step. Never rewrite `v1` in place.
