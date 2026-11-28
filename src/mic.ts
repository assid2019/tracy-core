/** Mic state: `unavailable` means this browser has no SpeechRecognition; `blocked` means permission was refused. */
export type MicState = 'idle' | 'listening' | 'unavailable' | 'blocked';

export const MIC_MESSAGES = {
  unsupported: "Voice isn't supported in this browser. Type instead.",
  blocked: 'Mic blocked. Allow it in the address bar.',
  noSpeech: "Didn't catch that. Try again.",
  noMic: 'No mic found. Check it is plugged in, or type instead.',
  offline: 'Voice needs an internet connection. Type instead.',
  failed: 'The mic stopped working. Try again, or type instead.',
} as const;

/** The parts of a SpeechRecognition result event the mic reads. */
export interface RecognitionResultEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<ArrayLike<{ readonly transcript: string }> & { readonly isFinal: boolean }>;
}

/** The parts of the browser's SpeechRecognition object the mic uses. */
export interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export type RecognitionConstructor = new () => Recognition;

export interface Mic {
  /** Starts listening for one utterance. Does nothing if unavailable or already listening. */
  start(): void;
  /** Stops listening. A final utterance already heard is still delivered. */
  stop(): void;
}

const browserRecognition = (): RecognitionConstructor | undefined => {
  const found: unknown =
    Reflect.get(globalThis, 'SpeechRecognition') ?? Reflect.get(globalThis, 'webkitSpeechRecognition');
  return typeof found === 'function' ? (found as RecognitionConstructor) : undefined;
};

const ERROR_OUTCOMES: { readonly [code: string]: readonly [MicState, string | null] | undefined } = {
  'not-allowed': ['blocked', MIC_MESSAGES.blocked],
  'service-not-allowed': ['blocked', MIC_MESSAGES.blocked],
  'no-speech': ['idle', MIC_MESSAGES.noSpeech],
  'audio-capture': ['idle', MIC_MESSAGES.noMic],
  network: ['idle', MIC_MESSAGES.offline],
  aborted: ['idle', null],
};

/**
 * Wraps the browser's SpeechRecognition. Each start() listens for one utterance and passes
 * its final text to onUtterance. onState reports every mic state change with a plain-words message.
 */
export function createMic(
  onUtterance: (utterance: string) => void,
  onState: (state: MicState, message: string | null) => void,
  RecognitionClass: RecognitionConstructor | undefined = browserRecognition(),
): Mic {
  if (RecognitionClass === undefined) {
    onState('unavailable', MIC_MESSAGES.unsupported);
    return { start: () => undefined, stop: () => undefined };
  }

  let active: Recognition | null = null;

  const start = (): void => {
    if (active !== null) return;
    const recognition = new RecognitionClass();
    recognition.lang = navigator.language || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let outcome: readonly [MicState, string | null] = ['idle', null];

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const utterance = result?.[0]?.transcript.trim() ?? '';
        if (result?.isFinal === true && utterance !== '') onUtterance(utterance);
      }
    };
    recognition.onerror = (event) => {
      outcome = ERROR_OUTCOMES[event.error] ?? ['idle', MIC_MESSAGES.failed];
    };
    recognition.onend = () => {
      active = null;
      onState(outcome[0], outcome[1]);
    };

    try {
      recognition.start();
    } catch {
      onState('idle', MIC_MESSAGES.failed);
      return;
    }
    active = recognition;
    onState('listening', null);
  };

  const stop = (): void => {
    active?.stop();
  };

  return { start, stop };
}
