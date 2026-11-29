import './style.css';
import { createMic, MIC_MESSAGES, type MicState } from './mic';
import { localTaskStore } from './store';
import { TaskList, type Task } from './tasks';

const UNDO_MS = 5000;

const byId = <T extends HTMLElement>(id: string, type: new () => T): T => {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`Tracy page is missing #${id}`);
  return el;
};

const micButton = byId('mic', HTMLButtonElement);
const micMessage = byId('mic-message', HTMLParagraphElement);
const form = byId('capture-form', HTMLFormElement);
const typeBox = byId('type-box', HTMLInputElement);
const tasksEl = byId('tasks', HTMLUListElement);
const emptyEl = byId('empty', HTMLParagraphElement);
const undoBar = byId('undo-bar', HTMLDivElement);
const undoButton = byId('undo', HTMLButtonElement);
const announcer = byId('announcer', HTMLParagraphElement);

const taskList = new TaskList(localTaskStore());

const announce = (message: string): void => {
  // Re-setting the same text is not announced again, so empty it first.
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = message;
  }, 50);
};

const showMicMessage = (message: string | null): void => {
  micMessage.textContent = message ?? '';
  micMessage.hidden = message === null;
};

// Task list rendering

const render = (tasks: readonly Task[]): void => {
  const focusedId =
    document.activeElement instanceof HTMLElement ? document.activeElement.dataset['taskId'] : undefined;
  tasksEl.replaceChildren(
    ...tasks.map((task) => {
      const li = document.createElement('li');
      li.className = 'task';

      const text = document.createElement('span');
      text.className = 'task-text';
      text.setAttribute('role', 'checkbox');
      text.setAttribute('aria-checked', String(task.done));
      text.tabIndex = 0;
      text.dataset['taskId'] = task.id;
      text.dataset['action'] = 'toggle';
      text.textContent = task.text;

      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.textContent = 'Remove';
      removeButton.setAttribute('aria-label', `Remove: ${task.text}`);
      removeButton.dataset['removeId'] = task.id;

      li.append(text, removeButton);
      return li;
    }),
  );
  emptyEl.hidden = tasks.length > 0;
  if (focusedId !== undefined) {
    tasksEl.querySelector<HTMLElement>(`[data-task-id="${CSS.escape(focusedId)}"]`)?.focus();
  }
};

taskList.subscribe(render);
render(taskList.all());

// Remove with undo

let pendingUndo: { undo: () => void; text: string; id: string } | null = null;
let undoTimer: number | undefined;

const hideUndo = (): void => {
  window.clearTimeout(undoTimer);
  const hadFocus = undoBar.contains(document.activeElement);
  pendingUndo = null;
  undoBar.hidden = true;
  if (hadFocus) typeBox.focus();
};

const startUndoTimer = (): void => {
  window.clearTimeout(undoTimer);
  undoTimer = window.setTimeout(hideUndo, UNDO_MS);
};

const focusTask = (id: string | undefined): void => {
  const el =
    id === undefined ? null : tasksEl.querySelector<HTMLElement>(`[data-task-id="${CSS.escape(id)}"]`);
  (el ?? typeBox).focus();
};

const removeTask = (id: string): void => {
  const before = taskList.all();
  const index = before.findIndex((t) => t.id === id);
  const task = before[index];
  if (task === undefined) return;
  const undo = taskList.remove(id);
  // Keep keyboard focus near where the removed task was: the next task, else the one above.
  const after = taskList.all();
  focusTask(after[Math.min(index, after.length - 1)]?.id);
  pendingUndo = { undo, text: task.text, id };
  undoBar.hidden = false;
  startUndoTimer();
  announce(`Removed: ${task.text}. Undo is available for 5 seconds.`);
};

undoButton.addEventListener('click', () => {
  if (pendingUndo === null) return;
  const { undo, text, id } = pendingUndo;
  undo();
  hideUndo();
  focusTask(id);
  announce(`Restored: ${text}`);
});

// The bar hides 5 seconds after a removal. It holds open only while the user
// points at it or moves keyboard focus onto it, then gets a fresh 5 seconds.
undoBar.addEventListener('pointerenter', () => {
  window.clearTimeout(undoTimer);
});
undoBar.addEventListener('pointerleave', () => {
  if (!undoBar.hidden && !undoBar.contains(document.activeElement)) startUndoTimer();
});
undoBar.addEventListener('focusin', () => {
  window.clearTimeout(undoTimer);
});
undoBar.addEventListener('focusout', () => {
  if (!undoBar.hidden) startUndoTimer();
});

// Done and remove on the task list

tasksEl.addEventListener('click', (event) => {
  if (!(event.target instanceof HTMLElement)) return;
  const removeId = event.target.closest<HTMLElement>('[data-remove-id]')?.dataset['removeId'];
  if (removeId !== undefined) {
    removeTask(removeId);
    return;
  }
  const toggleId = event.target.closest<HTMLElement>('[data-action="toggle"]')?.dataset['taskId'];
  if (toggleId !== undefined) taskList.toggleDone(toggleId);
});

tasksEl.addEventListener('keydown', (event) => {
  if (event.key !== ' ' && event.key !== 'Enter') return;
  if (!(event.target instanceof HTMLElement) || event.target.dataset['action'] !== 'toggle') return;
  const id = event.target.dataset['taskId'];
  if (id === undefined) return;
  event.preventDefault();
  taskList.toggleDone(id);
});

// Capture from the type box and the mic

/** Captures one task and announces it. Returns false when the text was empty or filler only. */
const captureFrom = (text: string): boolean => {
  const task = taskList.capture(text);
  if (task === null) return false;
  announce(`Captured: ${task.text}`);
  return true;
};

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (captureFrom(typeBox.value)) typeBox.value = '';
});

let micState: MicState = 'idle';

const mic = createMic(
  (utterance) => {
    if (captureFrom(utterance)) {
      showMicMessage(null);
    } else {
      showMicMessage(MIC_MESSAGES.noSpeech);
      announce(MIC_MESSAGES.noSpeech);
    }
  },
  (state, message) => {
    micState = state;
    micButton.hidden = state === 'unavailable';
    micButton.setAttribute('aria-pressed', String(state === 'listening'));
    micButton.textContent = state === 'listening' ? 'Listening…' : 'Mic';
    if (state === 'listening') showMicMessage(null);
    if (message !== null) {
      showMicMessage(message);
      if (state !== 'unavailable') announce(message);
    }
  },
);

micButton.addEventListener('click', () => {
  if (micState === 'listening') mic.stop();
  else mic.start();
});
