import { describe, expect, it } from 'vitest';
import { memoryTaskStore } from '../src/store';
import { captureTask, TaskList } from '../src/tasks';

describe('captureTask', () => {
  it.each([
    ['buy milk', 'Buy milk'],
    ['  buy   milk  ', 'Buy milk'],
    ['remind me to call mum', 'Call mum'],
    ['Remind me to call mum', 'Call mum'],
    ['I need to water the plants', 'Water the plants'],
    ['i have to pay rent', 'Pay rent'],
    ["Don't forget to book the dentist", 'Book the dentist'],
    ['don’t forget to book the dentist', 'Book the dentist'],
    ['add eggs', 'Eggs'],
    ['ADD eggs', 'Eggs'],
    ['todo: file taxes', 'File taxes'],
    ['Todo file taxes', 'File taxes'],
    ['address the letter', 'Address the letter'],
    ['todos for today', 'Todos for today'],
    ['remind me to add eggs', 'Add eggs'],
    ['call Sam at 5', 'Call Sam at 5'],
  ])('%j becomes %j', (input, output) => {
    expect(captureTask(input)).toBe(output);
  });

  it.each(['', '   ', 'add', 'Add.', 'todo', 'remind me to', '  I need to  ', "don't forget to"])(
    '%j is empty or filler only and returns null',
    (input) => {
      expect(captureTask(input)).toBeNull();
    },
  );
});

describe('TaskList', () => {
  it('captures a task at the top, not done', () => {
    const list = new TaskList(memoryTaskStore());
    list.capture('first');
    const task = list.capture('remind me to second');
    expect(task).toMatchObject({ text: 'Second', done: false });
    expect(list.all().map((t) => t.text)).toEqual(['Second', 'First']);
  });

  it('gives each task a unique id and a creation time', () => {
    const list = new TaskList(memoryTaskStore());
    const a = list.capture('a');
    const b = list.capture('b');
    expect(a?.id).not.toBe(b?.id);
    expect(typeof a?.createdAt).toBe('number');
  });

  it('ignores empty and filler-only text', () => {
    const list = new TaskList(memoryTaskStore());
    expect(list.capture('  ')).toBeNull();
    expect(list.capture('add')).toBeNull();
    expect(list.all()).toEqual([]);
  });

  it('toggles done on and off', () => {
    const list = new TaskList(memoryTaskStore());
    const task = list.capture('stretch');
    if (task === null) throw new Error('expected a task');
    list.toggleDone(task.id);
    expect(list.all()[0]?.done).toBe(true);
    list.toggleDone(task.id);
    expect(list.all()[0]?.done).toBe(false);
  });

  it('removes a task, and undo puts it back in its old position', () => {
    const list = new TaskList(memoryTaskStore());
    list.capture('c');
    const b = list.capture('b');
    list.capture('a');
    if (b === null) throw new Error('expected a task');
    const undo = list.remove(b.id);
    expect(list.all().map((t) => t.text)).toEqual(['A', 'C']);
    undo();
    expect(list.all().map((t) => t.text)).toEqual(['A', 'B', 'C']);
    undo();
    expect(list.all()).toHaveLength(3);
  });

  it('undo still works after another task was captured', () => {
    const list = new TaskList(memoryTaskStore());
    const only = list.capture('only');
    if (only === null) throw new Error('expected a task');
    const undo = list.remove(only.id);
    list.capture('new');
    undo();
    expect(list.all().map((t) => t.text)).toEqual(['Only', 'New']);
  });

  it('remove of an unknown id changes nothing', () => {
    const list = new TaskList(memoryTaskStore());
    list.capture('keep');
    list.remove('nope')();
    expect(list.all().map((t) => t.text)).toEqual(['Keep']);
  });

  it('tells subscribers about every change until they unsubscribe', () => {
    const list = new TaskList(memoryTaskStore());
    const seen: number[] = [];
    const unsubscribe = list.subscribe((tasks) => seen.push(tasks.length));
    const task = list.capture('one');
    if (task === null) throw new Error('expected a task');
    list.toggleDone(task.id);
    const undo = list.remove(task.id);
    undo();
    unsubscribe();
    list.capture('two');
    expect(seen).toEqual([1, 1, 0, 1]);
  });

  it('all() returns a copy the caller cannot use to change the task list', () => {
    const list = new TaskList(memoryTaskStore());
    list.capture('one');
    const copy = list.all() as unknown[];
    copy.pop();
    expect(list.all()).toHaveLength(1);
  });
});
