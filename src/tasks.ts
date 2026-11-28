import type { TaskStore } from './store';

/** One thing to do. Tasks are immutable: changes replace the object. */
export interface Task {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
  readonly createdAt: number;
}

/** Lead-in words trimmed once from the start of an utterance or a typed task. Longest first. */
const FILLER: readonly string[] = [
  "don't forget to",
  'don’t forget to',
  'remind me to',
  'i need to',
  'i have to',
  'todo',
  'add',
];

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Filler only counts as a whole phrase: "add milk" loses "add", "address" keeps it. */
const FILLER_PATTERN = new RegExp(
  `^(?:${FILLER.map(escapeRegExp).join('|')})(?=$|[\\s,:;.!?\\-–—])[\\s,:;.!?\\-–—]*`,
  'i',
);

/**
 * Capture: turns one utterance or one typed task into the text of one task.
 * Trims whitespace and one leading filler phrase, capitalises the first letter,
 * and returns null when nothing is left.
 */
export function captureTask(text: string): string | null {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  const rest = trimmed.replace(FILLER_PATTERN, '').trim();
  if (rest === '') return null;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

const newId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

type Listener = (tasks: readonly Task[]) => void;

/** The ordered task list, newest first, saved through a TaskStore on every change. */
export class TaskList {
  readonly #store: TaskStore;
  #tasks: Task[];
  readonly #listeners = new Set<Listener>();

  constructor(store: TaskStore) {
    this.#store = store;
    this.#tasks = store.load();
  }

  all(): readonly Task[] {
    return [...this.#tasks];
  }

  /** Captures one task at the top of the task list. Returns null for empty or filler-only text. */
  capture(text: string): Task | null {
    const captured = captureTask(text);
    if (captured === null) return null;
    const task: Task = { id: newId(), text: captured, done: false, createdAt: Date.now() };
    this.#tasks = [task, ...this.#tasks];
    this.#changed();
    return task;
  }

  toggleDone(id: string): void {
    if (!this.#tasks.some((task) => task.id === id)) return;
    this.#tasks = this.#tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
    this.#changed();
  }

  /** Removes a task. The returned function puts it back in its old position (once). */
  remove(id: string): () => void {
    const index = this.#tasks.findIndex((task) => task.id === id);
    const task = this.#tasks[index];
    if (task === undefined) return () => undefined;
    this.#tasks = this.#tasks.filter((t) => t.id !== id);
    this.#changed();
    let undone = false;
    return () => {
      if (undone || this.#tasks.some((t) => t.id === id)) return;
      undone = true;
      const at = Math.min(index, this.#tasks.length);
      this.#tasks = [...this.#tasks.slice(0, at), task, ...this.#tasks.slice(at)];
      this.#changed();
    };
  }

  /** Calls fn after every change. Returns a function that stops the calls. */
  subscribe(fn: Listener): () => void {
    this.#listeners.add(fn);
    return () => {
      this.#listeners.delete(fn);
    };
  }

  #changed(): void {
    this.#store.save(this.#tasks);
    const snapshot = this.all();
    for (const fn of this.#listeners) fn(snapshot);
  }
}
