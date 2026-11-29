import { describe, expect, it } from 'vitest';
import {
  createMic,
  MIC_MESSAGES,
  type MicState,
  type Recognition,
  type RecognitionConstructor,
  type RecognitionResultEvent,
} from '../src/mic';

/** A stand-in for the browser's SpeechRecognition that tests drive by hand. */
const fakeRecognition = () => {
  const instances: FakeRecognition[] = [];
  class FakeRecognition implements Recognition {
    lang = '';
    continuous = true;
    interimResults = true;
    maxAlternatives = 5;
    onresult: ((event: RecognitionResultEvent) => void) | null = null;
    onerror: ((event: { readonly error: string }) => void) | null = null;
    onend: (() => void) | null = null;
    started = false;
    constructor() {
      instances.push(this);
    }
    start(): void {
      this.started = true;
    }
    stop(): void {
      this.onend?.();
    }
    hear(text: string, isFinal = true): void {
      const result = Object.assign([{ transcript: text }], { isFinal });
      this.onresult?.({ resultIndex: 0, results: [result] });
    }
    fail(error: string): void {
      this.onerror?.({ error });
      this.onend?.();
    }
  }
  const Ctor: RecognitionConstructor = FakeRecognition;
  const last = (): FakeRecognition => {
    const r = instances.at(-1);
    if (r === undefined) throw new Error('no recognition started');
    return r;
  };
  return { Ctor, last, instances };
};

const setup = () => {
  const fake = fakeRecognition();
  const utterances: string[] = [];
  const states: [MicState, string | null][] = [];
  const mic = createMic(
    (u) => utterances.push(u),
    (s, m) => states.push([s, m]),
    fake.Ctor,
  );
  return { fake, mic, utterances, states };
};

describe('createMic', () => {
  it('reports unavailable with the plain-words message when SpeechRecognition is missing', () => {
    const states: [MicState, string | null][] = [];
    const mic = createMic(
      () => undefined,
      (s, m) => states.push([s, m]),
      undefined,
    );
    expect(states).toEqual([['unavailable', "Voice isn't supported in this browser. Type instead."]]);
    expect(() => {
      mic.start();
    }).not.toThrow();
  });

  it('listens for one final utterance, then goes back to idle', () => {
    const { fake, mic, utterances, states } = setup();
    mic.start();
    expect(fake.last().started).toBe(true);
    expect(fake.last().continuous).toBe(false);
    expect(fake.last().interimResults).toBe(false);
    expect(states).toEqual([['listening', null]]);

    fake.last().hear('  remind me to call mum ');
    fake.last().stop();
    expect(utterances).toEqual(['remind me to call mum']);
    expect(states.at(-1)).toEqual(['idle', null]);
  });

  it('ignores results that are not final', () => {
    const { fake, mic, utterances } = setup();
    mic.start();
    fake.last().hear('call', false);
    expect(utterances).toEqual([]);
  });

  it('start while listening does not start a second recognition', () => {
    const { fake, mic } = setup();
    mic.start();
    mic.start();
    expect(fake.instances).toHaveLength(1);
  });

  it.each([
    ['not-allowed', 'blocked', 'Mic blocked. Allow it in the address bar.'],
    ['service-not-allowed', 'blocked', 'Mic blocked. Allow it in the address bar.'],
    ['no-speech', 'idle', "Didn't catch that. Try again."],
    ['audio-capture', 'idle', MIC_MESSAGES.noMic],
    ['network', 'idle', MIC_MESSAGES.offline],
    ['aborted', 'idle', null],
    ['something-new', 'idle', MIC_MESSAGES.failed],
  ])('error %s becomes %s with a plain-words message', (error, state, message) => {
    const { fake, mic, states } = setup();
    mic.start();
    fake.last().fail(error);
    expect(states.at(-1)).toEqual([state, message]);
  });

  it('can listen again after an error', () => {
    const { fake, mic, states } = setup();
    mic.start();
    fake.last().fail('no-speech');
    mic.start();
    expect(fake.instances).toHaveLength(2);
    expect(states.at(-1)).toEqual(['listening', null]);
  });

  it('reports a failure instead of throwing when the browser refuses to start', () => {
    class Refusing implements Recognition {
      lang = '';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult = null;
      onerror = null;
      onend = null;
      start(): void {
        throw new Error('InvalidStateError');
      }
      stop(): void {
        // nothing to stop
      }
    }
    const states: [MicState, string | null][] = [];
    const mic = createMic(
      () => undefined,
      (s, m) => states.push([s, m]),
      Refusing,
    );
    expect(() => {
      mic.start();
    }).not.toThrow();
    expect(states).toEqual([['idle', MIC_MESSAGES.failed]]);
  });
});
