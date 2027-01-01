// Class listener: the shapes every part shares. Only the orchestrator changes this file (docs/product/class-listener/CONTRACT.md).
// Seconds are always counted from the first sample of the class, silences included.

export type EngineId = 'shruti' | 'android' | 'indic' | 'apple-speech' | 'apple-dictation' | 'cloudflare-whisper' | 'groq-whisper' | 'sarvam-saaras' | 'stand-in';
export type AiId = 'cloudflare-feedback' | 'groq-feedback' | 'phone-ai' | 'rules';
export type Language = 'auto' | 'en' | 'hi' | 'hinglish';

export type ClassInfo = { id: string; name: string; plan: string; skills: string[]; /** Invented names only. */ children: string[]; engine: EngineId; ai: AiId; language: Language; startedAt: string };

/** What an engine or an AI can do on this phone. `why`: shown when it is greyed out. `runsAs`: the program that really runs, e.g. a package name. */
export type Ability<Id extends string = EngineId> = { id: Id; ready: boolean; why: string | null; runsAs: string | null; stays: 'phone' | 'leaves' | 'unknown'; cost: 'free' | 'paid'; /** What this phone itself lists, e.g. hi-IN; whether Hindi is there is read here, never in runsAs. */ languages: string[]; /** A model must first be downloaded: ready is false until Hearing.download is done. */ needs?: 'download'; /** Size of that download in MB, when it is known. */ mb?: number };

/** score 0 to 1; null: the engine gives none. voice: does it sound like the coach; null: not measured. It marks, it never removes. */
export type Word = { text: string; from: number; to: number; score: number | null; doubtful: boolean };
export type Voice = 'coach' | 'unsure' | 'other' | null;
/** One stretch of speech between two pauses. Never joined with the next one: sentences are not guessed. */
export type Utterance = { id: string; from: number; to: number; words: Word[]; voice: Voice };
export type Transcript = { classId: string; engine: EngineId; runsAs: string; stays: Ability['stays']; from: number; to: number; utterances: Utterance[]; /** Milliseconds of work. */ ms: number; /** Stretches the engine did not hear, with the reason. */ gaps: { from: number; to: number; why: string }[] };

// ---- Recorder (listener/modules/recorder) ----
export type RecorderState = 'idle' | 'recording' | 'silenced' | 'stopped';
export type StopReason = 'asked' | 'killed' | 'microphone-lost' | 'phone-full' | 'battery' | 'refused' | 'error';
export type RecorderStatus = { state: RecorderState; classId: string | null; seconds: number; /** Seconds in which another app or a call had the microphone. */ missing: number; /** 0 to 1 */ level: number; reason: StopReason | null };
/** One AAC ADTS file of about 5 s; one encoder over the whole class, so files join without a gap. */
export type Piece = { file: string; from: number; to: number; silenced: boolean };
export type Meter = { /** seconds of the class */ at: number; /** 0 to 100; -1: unknown */ battery: number; charging: boolean; heat: 'none' | 'light' | 'moderate' | 'severe' | 'critical' | 'unknown'; memoryMb: number };
export type Recorder = {
  permission(): Promise<'granted' | 'refused' | 'blocked'>; /** Asks once. */ ask(): Promise<'granted' | 'refused' | 'blocked'>;
  start(classId: string): Promise<void>; stop(): Promise<void>; status(): Promise<RecorderStatus>; onStatus(f: (s: RecorderStatus) => void): () => void;
  /** Classes cut off by a kill or a crash, closed and readable. */ recovered(): Promise<string[]>; pieces(classId: string): Promise<Piece[]>; meters(classId: string): Promise<Meter[]>;
  /** Writes a WAV (PCM16, mono, 16 kHz) of this stretch into the class folder and gives its name. */ cut(classId: string, from: number, to: number): Promise<string>;
  play(classId: string, from: number, to?: number): Promise<void>; pause(): Promise<void>; onPlay(f: (at: number, playing: boolean) => void): () => void;
  /** Small text files in the class folder, written whole or not at all. null: not there. */ read(classId: string, name: string): Promise<string | null>; write(classId: string, name: string, text: string): Promise<void>;
  /** For the compare door only: the bytes of a file that cut() made. */ bytes(classId: string, name: string): Promise<Uint8Array>; /** Removes a file that cut() made; any other name is refused. */ drop(classId: string, name: string): Promise<void>;
  classes(): Promise<string[]>; remove(classId: string): Promise<void>; removeAll(): Promise<void>;
};

// ---- Hearing on the phone (listener/modules/hear) ----
export type Hearing = {
  abilities(): Promise<Ability[]>;
  /** After a tap only. part: 0 to 1, null: not known. Gives the ability as it is afterwards. */ download(engine: EngineId, onProgress: (part: number | null) => void): Promise<Ability>;
  /** Hears the running class from the recorder's own sound; never opens the microphone. Goes on when JavaScript sleeps and keeps what it heard in words-<engine>.jsonl. */
  live(classId: string, engine: EngineId, names: string[], language: Language): Promise<void>; stopLive(): Promise<void>;
  /** The same engines on a stretch that is already recorded. */ run(classId: string, engine: EngineId, from: number, to: number, names: string[], language: Language): Promise<Transcript>; cancel(): Promise<void>;
  transcript(classId: string, engine: EngineId): Promise<Transcript | null>; onUtterance(f: (classId: string, engine: EngineId, u: Utterance, /** false: may still change */ final: boolean) => void): () => void;
};

// ---- Later track: the coach's voice, the phone's own AI (CONTRACT.md, decision 12) ----
/** The sample stays in coach-voice/ on the phone. Marks Utterance.voice; never removes words. enrol: the coach reads the three sentences once. */
export type CoachVoice = { state(): Promise<{ ready: boolean; enrolled: boolean; why: string | null; /** A file must first be got: ready is false until `download` is done. */ needs?: 'download'; /** Which sample; marks made with another one count no more. */ sample?: string | null }>; enrol(sentence: 0 | 1 | 2): Promise<{ ok: boolean; why: string | null }>; remove(): Promise<void>;
  /** Ends the listening and deletes sentences that were not finished; a finished sample stays. */ leave?(): Promise<void>;
  /** After a tap only; it only receives. part: 0 to 1. */ download?(onProgress: (part: number) => void): Promise<void>;
  /** One mark for each stretch of a class that is over (CONTRACT.md, decision 25). */ mark?(classId: string, stretches: { id: string; from: number; to: number }[]): Promise<Record<string, Exclude<Voice, null>>> };
export type PhoneAi = { ability(): Promise<Ability<AiId>>; write(prompt: string): Promise<string> };

// ---- Summary (listener/summary) ----
export type Part = 'done' | 'worked' | 'hard' | 'child' | 'important' | 'next' | 'parent';
/** look: "Please look", a real sign that something may be wrong (CONTRACT.md, decision 19). */
export type Important = 'safety' | 'injury' | 'upset' | 'first-success' | 'look';
/** A line without a source does not exist: quote is word for word from the transcript, utterances is never empty. */
export type Line = { id: string; part: Part; child: string | null; important: Important | null; text: string; quote: string; utterances: string[]; from: number; to: number; by: 'ai' | 'rules' };
/** The exact text that left the phone (names already hidden) and its answer's size. */
export type Sent = { ai: AiId; body: string; bytesOut: number; bytesIn: number; ms: number };
export type Summary = { classId: string; engine: EngineId; ai: AiId; lines: Line[]; /** (f) */ nothingHeard: string[]; /** from, to: its moment in the class, when known. */ dropped: { text: string; why: string; from?: number; to?: number }[]; sent: Sent[]; ms: number; /** Plain words when the AI could not be used and the rules answered. */ note: string | null };
export type Summarise = (info: ClassInfo, words: Transcript, ai: AiId, gate: Gate) => Promise<Summary>;

// ---- The only way out of the phone (listener/gate) ----
/** sent: the prompt, when it had already left the phone; it is shown and counted like any other. */
export type Failure = { ok: false; code: string; left?: number; sent?: string };
/** One picked passage, names hidden. `n` is its number in the request; the phone keeps which seconds belong to it. */
export type ClassSummaryRequest = { engine: Exclude<AiId, 'phone-ai' | 'rules'>; language: Language; subject: string; plan: string; skills: string[]; children: string[]; passages: { n: number; text: string }[]; instruction: string | null };
export type ClassSummaryAnswer = { ok: true; engine: string; lines: { part: Exclude<Part, 'important'>; child: string | null; text: string; quote: string; n: number }[]; dropped: { text: string; why: string }[]; sent: string; ms: number; left: number } | Failure;
/** Made only by the press of "Send this piece"; used once. */
export type Tap = { readonly classId: string; readonly from: number; readonly to: number; readonly engines: readonly EngineId[] };
export type Gate = {
  signIn(email: string, password: string): Promise<{ ok: true; admin: boolean } | Failure>; signOut(): Promise<void>; cloud(): Promise<{ engines: Ability[]; ais: Ability<AiId>[] } | Failure>;
  words(r: ClassSummaryRequest): Promise<ClassSummaryAnswer>; sound(tap: Tap, engine: EngineId, language: Language): Promise<Transcript | Failure>;
  /** Requests left today for each service, as the server last said; null: not asked yet. */ left(): Partial<Record<'cloudflare' | 'groq' | 'sarvam', number>> | null;
};

// ---- Ratings, comparison, report ----
/** Every rating belongs to one summary: the words of one engine, written by one AI. */
export type Rating = { engine: EngineId; ai: AiId } & ({ line: string; verdict: 'right' | 'wrong' | 'wrong-child' } | { line: null; verdict: 'missing'; part: Part; text: string });
export type CompareRow = { classId: string; from: number; to: number; engine: EngineId; ok: boolean; why: string | null; stays: Ability['stays']; cost: Ability['cost']; ms: number | null; doubtful: number | null; wrongPercent: number | null; namesRight: number | null; namesSaid: number | null; winner: boolean };
export type Report = { classId: string; phone: string; system: string; app: string; minutes: number; missing: number; batteryUsed: number | null; heat: Meter['heat']; /** null: not measured; never 0 in its place. */ memoryMb: number | null; summaryReadyAfter: number | null; engine: string; ai: AiId | null; stays: Ability['stays']; words: number; /** null: the engine gives no scores. */ doubtful: number | null; requests: number; bytes: number; ratings: Rating[] };
