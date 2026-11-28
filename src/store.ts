import type { Task } from './tasks';

/** Key the task list is saved under. A new stored shape needs a new key (see ADR 0002). */
export const TASKS_KEY = 'tracy.tasks.v1';
/** Unreadable or wrong-shaped data is moved here, and Tracy starts with an empty task list. */
export const CORRUPT_KEY = 'tracy.tasks.corrupt';

/** Where the task list is saved. load and save never throw. */
export interface TaskStore {
  load(): Task[];
  save(tasks: readonly Task[]): void;
}

/** The part of the Web Storage API a TaskStore needs. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const isTask = (value: unknown): value is Task => {
  if (typeof value !== 'object' || value === null) return false;
  const { id, text, done, createdAt } = value as { [K in keyof Task]?: unknown };
  return (
    typeof id === 'string' &&
    typeof text === 'string' &&
    typeof done === 'boolean' &&
    typeof createdAt === 'number' &&
    Number.isFinite(createdAt)
  );
};

const parseSaved = (raw: string): Task[] | null => {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const { version, tasks } = data as { version?: unknown; tasks?: unknown };
  if (version !== 1 || !Array.isArray(tasks) || !tasks.every(isTask)) return null;
  return tasks.map(({ id, text, done, createdAt }) => ({ id, text, done, createdAt }));
};

const browserStorage = (): StorageLike | undefined => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * Saves the task list in this browser's localStorage as `{ version: 1, tasks }`.
 * With no storage (blocked or missing), it keeps the task list in memory only.
 */
export function localTaskStore(storage: StorageLike | undefined = browserStorage()): TaskStore {
  const inMemory = memoryTaskStore();
  if (storage === undefined) return inMemory;
  return {
    load() {
      let raw: string | null;
      try {
        raw = storage.getItem(TASKS_KEY);
      } catch {
        return [];
      }
      if (raw === null) return [];
      const tasks = parseSaved(raw);
      if (tasks !== null) return tasks;
      try {
        storage.setItem(CORRUPT_KEY, raw);
        storage.removeItem(TASKS_KEY);
      } catch {
        // Storage refused the write: start empty anyway.
      }
      return [];
    },
    save(tasks) {
      try {
        storage.setItem(TASKS_KEY, JSON.stringify({ version: 1, tasks }));
      } catch {
        // Quota or privacy mode: the task list stays correct in memory for this visit.
      }
    },
  };
}

/** Keeps the task list in memory. Used in tests, and when the browser offers no storage. */
export function memoryTaskStore(initial: readonly Task[] = []): TaskStore {
  let saved: Task[] = [...initial];
  return {
    load: () => [...saved],
    save: (tasks) => {
      saved = [...tasks];
    },
  };
}
