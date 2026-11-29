import { describe, expect, it } from 'vitest';
import { CORRUPT_KEY, localTaskStore, memoryTaskStore, TASKS_KEY, type StorageLike } from '../src/store';
import { TaskList } from '../src/tasks';

const fakeStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
  return { storage, data };
};

describe('task list persistence', () => {
  it('a reload shows the same tasks in the same order, newest first (memory store)', () => {
    const store = memoryTaskStore();
    const before = new TaskList(store);
    before.capture('one');
    before.capture('two');
    before.capture('three');
    before.toggleDone(before.all()[2]?.id ?? '');

    const after = new TaskList(store);
    expect(after.all()).toEqual(before.all());
    expect(after.all().map((t) => t.text)).toEqual(['Three', 'Two', 'One']);
    expect(after.all()[2]?.done).toBe(true);
  });

  it(`saves under ${TASKS_KEY} as { version: 1, tasks } and reloads from it`, () => {
    const { storage, data } = fakeStorage();
    const before = new TaskList(localTaskStore(storage));
    before.capture('one');
    before.capture('two');

    const saved: unknown = JSON.parse(data.get(TASKS_KEY) ?? 'null');
    expect(saved).toMatchObject({ version: 1, tasks: [{ text: 'Two' }, { text: 'One' }] });

    const after = new TaskList(localTaskStore(storage));
    expect(after.all()).toEqual(before.all());
  });

  it('saves a removal, and its undo', () => {
    const { storage } = fakeStorage();
    const list = new TaskList(localTaskStore(storage));
    const task = list.capture('one');
    if (task === null) throw new Error('expected a task');
    const undo = list.remove(task.id);
    expect(new TaskList(localTaskStore(storage)).all()).toEqual([]);
    undo();
    expect(new TaskList(localTaskStore(storage)).all().map((t) => t.text)).toEqual(['One']);
  });

  it.each([
    ['not JSON', '{oops'],
    ['JSON null', 'null'],
    ['a bare array', '[]'],
    ['the wrong version', JSON.stringify({ version: 2, tasks: [] })],
    ['tasks not an array', JSON.stringify({ version: 1, tasks: {} })],
    [
      'a wrong-shaped task',
      JSON.stringify({ version: 1, tasks: [{ id: 'a', text: 'x', done: 'no', createdAt: 1 }] }),
    ],
    ['a task with no createdAt', JSON.stringify({ version: 1, tasks: [{ id: 'a', text: 'x', done: false }] })],
  ])('moves %s aside and starts empty without throwing', (_label, raw) => {
    const { storage, data } = fakeStorage({ [TASKS_KEY]: raw });
    const list = new TaskList(localTaskStore(storage));
    expect(list.all()).toEqual([]);
    expect(data.get(CORRUPT_KEY)).toBe(raw);
    expect(data.has(TASKS_KEY)).toBe(false);
  });

  it('keeps working in memory when storage throws on every call', () => {
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    const list = new TaskList(localTaskStore(throwing));
    expect(list.all()).toEqual([]);
    expect(() => list.capture('still works')).not.toThrow();
    expect(list.all().map((t) => t.text)).toEqual(['Still works']);
  });
});
