// The Voice lab: what the page and the server function voice-lab say to each other, and the one shape of every recorder, transcriber and feedback provider.
// One file for both: the page's build takes it from here (docs/product/voice-lab/CONTRACT.md). Types and constants only.

export const KINDS = ['recorder', 'transcriber', 'feedback'] as const;
export type Kind = (typeof KINDS)[number];
/** Whose free day is used. Speech and feedback of one service share it. */
export const SERVICES = ['cloudflare', 'groq', 'sarvam'] as const;
export type LabService = (typeof SERVICES)[number];
/** Requests left today for the whole lab. */
export type Left = Record<LabService, number>;

export const LAB_PATH = '/functions/v1/voice-lab/';
/** The last part of the address. All are POST; `transcribe` takes a form, the others JSON. */
export const DO = ['options', 'transcribe', 'feedback', 'prompts', 'prompt-save', 'prompt-delete', 'choice', 'choice-save'] as const;
export type Do = (typeof DO)[number];

export const LAB = {
  /** Every recording and every chosen file becomes this: WAV, 16 bit, one channel. */ rate: 16_000, /** Recording stops by itself. */ seconds: 180, /** 180 seconds are 5,760,044 bytes. */ soundBytes: 6_000_000,
  /** Size of one stored row of sound; RecordInput.piece comes more often. */ pieceSeconds: 2,
  /** Requests to one service in one UTC day. One request = one call that leaves our server. */ usesPerDay: 20,
  serverMs: { transcribe: 60_000, feedback: 40_000, other: 10_000 }, pageMs: { transcribe: 65_000, feedback: 45_000, other: 12_000 },
  names: 30, nameLetters: 40, skills: 20, inputLetters: 80, words: 6_000, instruction: 8_000, promptName: 60, prompts: 50, lineLetters: 500,
  /** An option's id, also as the database takes it. */ id: /^[a-z0-9][a-z0-9-]{1,39}$/,
} as const;

/** `status` 0: said by the phone itself, never by the server. `say` is what the founder reads. */
export const LAB_ERRORS = {
  METHOD: { status: 405, say: 'The page asked in the wrong way. Reload it.' },
  SIGN_IN: { status: 401, say: 'Please sign in again.' },
  NOT_ADMIN: { status: 403, say: 'This account is not an admin.' },
  INVALID: { status: 400, say: 'Something in the request is missing or not as expected.' },
  TOO_LARGE: { status: 413, say: 'The recording is too large to send.' },
  TOO_LONG: { status: 413, say: 'The recording is longer than this engine takes.' },
  NOT_SOUND: { status: 415, say: 'This file is not a sound that can be read.' },
  NEEDS_KEY: { status: 503, say: 'This service has no key here, or its no-storage promise is not confirmed.' },
  LIMIT: { status: 429, say: 'Today’s free requests of the lab are used up for this service.' },
  FULL: { status: 503, say: 'The service is full just now. Try again later.' },
  SLOW: { status: 504, say: 'The service took too long.' },
  NO_SPEECH: { status: 422, say: 'No speech was heard in this recording.' },
  NAME_IN_PROMPT: { status: 422, say: 'The prompt holds a name from your list, a link, an e-mail address or letters we cannot check. Take it out first.' },
  NOTHING_TO_SEND: { status: 422, say: 'Nothing was left to send after our safety checks.' },
  BAD_ANSWER: { status: 502, say: 'The service answered, but not in the form that was asked.' },
  PROVIDER: { status: 502, say: 'The service failed.' },
  TAKEN: { status: 409, say: 'A prompt version with this name exists already.' },
  IN_USE: { status: 409, say: 'This prompt version is part of your saved choice.' },
  MANY: { status: 409, say: 'There are 50 prompt versions. Delete one first.' },
  GONE: { status: 404, say: 'This prompt version is no longer there.' },
  UNAVAILABLE: { status: 502, say: 'Our own check could not be made. Nothing was sent on.' },
  OFFLINE: { status: 0, say: 'No connection. Your recording is safe on this phone.' },
  MIC_REFUSED: { status: 0, say: 'The microphone is not allowed. Allow it in the browser settings.' },
  MIC_NONE: { status: 0, say: 'This device has no microphone.' },
  MIC_BUSY: { status: 0, say: 'The microphone could not be opened. Another app or a call may be using it. Close it and try again.' },
  NOT_HERE: { status: 0, say: 'This does not work in this browser.' },
  DOWNLOAD: { status: 0, say: 'The download did not finish. Try again.' },
  WRONG_FILE: { status: 0, say: 'The downloaded file is not the one we checked. It was not used.' },
  NO_ROOM: { status: 0, say: 'This phone has no room left. Delete old recordings.' },
  STOPPED: { status: 0, say: 'You stopped this run.' },
} as const satisfies Record<string, { status: number; say: string }>;
export type LabError = keyof typeof LAB_ERRORS;
export const PHONE_ERRORS: readonly LabError[] = ['OFFLINE', 'MIC_REFUSED', 'MIC_NONE', 'MIC_BUSY', 'NOT_HERE', 'DOWNLOAD', 'WRONG_FILE', 'NO_ROOM', 'STOPPED'];
/** After these a request has been used: it left, or was about to. */
export const FAILED: readonly LabError[] = ['FULL', 'SLOW', 'BAD_ANSWER', 'PROVIDER'];

/** `sent`: only of `feedback`, never of `transcribe` (sound and its raw answer are not sent back): what had left before it failed, shown like that of a good run. `words`: only with NAME_IN_PROMPT, the words to take out. */
export type Failure = { ok: false; code: LabError; left?: Left; sent?: Sent[]; words?: string[] };
export type Result<T> = ({ ok: true; left?: Left } & T) | Failure;

/* ---------- one interface for every kind ---------- */
export type Option = {
  id: string; kind: Kind; name: string; place: 'phone' | 'browser' | 'cloud'; /** Null: no cloud service is used. */ service: LabService | null;
  sound: 'stays' | 'leaves' | 'may-leave'; /** Plain words. */ cost: string; limit: string; /** The maker's own page, and the licence. */ maker: string; licence: string;
  /** False for every Whisper: its own score then never makes a word sure or doubtful by itself. */ scoreTrusted: boolean; /** Gives words while someone talks. */ live: boolean;
  /** Bytes to download first. */ download?: number; /** Longest sound it takes, when shorter than LAB.seconds. */ mostSeconds?: number;
  /** Opens the microphone itself: feed() does nothing, and our recorder never runs beside it. */ ownMicrophone?: true;
};
export type Status = { state: 'ready' | 'needs-download' | 'needs-key' | 'not-on-this-phone'; /** Why, in plain words; empty when ready. */ why: string };
export type How = { signal: AbortSignal; /** 0 to 1, for a download or a long run. */ progress?(part: number): void };
export interface Provider<In, Out> { option: Option; status(): Promise<Status>; run(input: In, how: How): Promise<Result<Out>> }

/** Founder's inputs. Kept on the device only; `feedback` sends them to our server, which hides the names in all of them before an AI is asked and keeps nothing. */
export type Inputs = { subject: string; className: string; ages: string; names: string[]; skills: string[]; language: Language };
export type Language = 'auto' | 'en' | 'hi' | 'hinglish';

/* recorder */
export type Pcm = { /** Second in the recording, pauses left out. */ at: number; /** 16 bit, LAB.rate, one channel. */ samples: Int16Array };
/** `piece` is called about every 250 ms and once at the end; Lab.record collects them into rows of LAB.pieceSeconds. `level`: 0 to 1, about ten times a second. `ended`: a call or a pulled headset ended it. */
export type RecordInput = { piece(p: Pcm): void; level(loud: number): void; ended(): void };
/** `asked` and `on`: which processing was asked for, and which the phone says is on; null: it does not say. */
export type Processing = Record<'voiceIsolation' | 'noiseSuppression' | 'autoGainControl' | 'echoCancellation', boolean | null>;
export type Recording = { asked: Processing; on: Processing; pause(): void; resume(): void; seconds(): number; /** Resolves after the last piece was handed over. `missing`: seconds the clock ran but no sound came. */ stop(): Promise<{ seconds: number; missing: number }>; cancel(): void };
export type Recorder = Provider<RecordInput, { recording: Recording }>;
export type Quality = { seconds: number; missing: number; /** Shares of the time, 0 to 1. */ tooQuiet: number; tooLoud: number; /** dB below full scale. */ noise: number; speech: number; /** Seconds with loud noise, for the doubtful words. */ loudAt: number[]; asked: Processing; on: Processing };

/* transcriber */
/** `names` is used by engines on the phone only, as keywords; it never goes to a cloud service or to our server. */
export type HearInput = { /** A WAV as LAB says. */ sound: Uint8Array; language: Language; names: string[] };
/** `estimated`: placed inside its piece by its length. `score` 0 to 1, null when the engine gives none; Option.scoreTrusted says whether it counts. */
export type Word = { text: string; from: number; to: number; timed: 'engine' | 'estimated'; score: number | null };
/** `text` is the words joined with one space, stops and commas with their word. `firstMs`, `lagMs`: only of a live run. */
export type Transcript = { engine: string; text: string; pieces: { from: number; to: number; text: string }[]; words: Word[]; ms: number; firstMs: number | null; lagMs: number | null };
export type LiveHearing = { feed(p: Pcm): void; finish(): Promise<Result<Transcript>>; cancel(): void };
export type Transcriber = Provider<HearInput, Transcript> & { /** Only when option.live. `words` gives all words so far; the first `settled` of them no longer change (left out: all may). */ live?(input: Omit<HearInput, 'sound'>, words: (t: Pick<Transcript, 'text' | 'words'> & { settled?: number }) => void, how: How): Promise<Result<{ hearing: LiveHearing }>> };

/* doubtful words, worked out on the device */
export const REASONS = {
  LOW_SCORE: 'The engine was not sure', HEARD_DIFFERENTLY: 'Another engine heard it differently', NEAR_NAME: 'It is close to a name on your list', LOUD_NOISE: 'It was loud at that second', ONE_LISTENER: 'Only one engine listened, so nothing checks it',
} as const;
export type Reason = keyof typeof REASONS;
export type Marked = Word & { state: 'sure' | 'doubtful' | 'noisy'; reasons: Reason[]; /** What the other engine heard here. */ other: string | null; /** The name it is close to. */ name: string | null };

/* feedback */
/** `words`: the transcript as the founder left it, names in it. `instruction` null: the lab's original. */
export type FeedbackInput = { words: string; inputs: Inputs; instruction: string | null };
export type Part = 'coach' | 'parent' | 'children' | 'next' | 'unsure';
/** `quote` is words.slice(from, to), so it is there by construction. `child`: place in Inputs.names. */
export type FeedbackLine = { text: string; quote: string; from: number; to: number; child: number | null };
export const DROPS = {
  NO_SOURCE: 'Its words are not in the transcript', WRONG_CHILD: 'Its words are not clearly about this child', UNKNOWN_CHILD: 'It names a child who is not on your list', NAME: 'It holds a name nobody said', FORBIDDEN: 'It holds a score, a comparison, a diagnosis or something about harm', FORM: 'It is empty, too long or not in plain English', PARENTS: 'It names a child in the message for all parents',
} as const;
export type Dropped = { part: Part; text: string; quote: string; why: keyof typeof DROPS };
/** A sentence our checks did not let out. */
export type Withheld = { quote: string; why: 'SAFETY' | 'ORDER' };
export type Feedback = { engine: string } & Record<Part, FeedbackLine[]> & { dropped: Dropped[]; withheld: Withheld[]; /** So that the device can show the names again. */ labels: { label: string; name: string }[]; /** Empty: no AI was asked. */ sent: Sent[]; ms: number };
export type FeedbackProvider = Provider<FeedbackInput, Feedback>;

/** One call as it left the server. `body` is the text handed to fetch, not a second making of it. The key is in a header and never here; an account number in `url` stands as "…". */
export type Sent = { service: LabService; method: 'POST'; url: string; body: string; ms: number; /** Of `body`, as UTF-8. */ bytes: number; /** Null: no answer came. */ status: number | null; /** The answer, unread by our checks. */ raw: string };
/** What a test compares with the call that was caught. */
export const WHOLE_OF_A_REQUEST = ['method', 'url', 'body'] as const satisfies readonly (keyof Sent)[];

/* ---------- requests and answers ---------- */
export type OptionsAnswer = { options: { option: Option; status: Status }[]; left: Left; /** UTC, YYYY-MM-DD. */ day: string; /** The lab's original instruction. */ original: string };
/** The form of `transcribe`: `engine`, `language`, `sound` (one WAV). No names and no other input: the server gets none it does not need. */
export const TRANSCRIBE_FORM = { engine: 'engine', language: 'language', sound: 'sound' } as const;
export type FeedbackRequest = FeedbackInput & { engine: string };
export type PromptVersion = { id: string; name: string; instruction: string; at: string };
/** `names` only to refuse a prompt that holds one; it is neither stored nor logged. */
export type PromptSaveRequest = { name: string; instruction: string; names: string[] };
/** `second`: the engine that checks the first. `prompt` null: the original. */
export type Choice = { recorder: string; transcriber: string; second: string | null; feedback: string; prompt: string | null };
export type Answers = { options: OptionsAnswer; transcribe: Transcript; feedback: Feedback; prompts: { versions: PromptVersion[] }; 'prompt-save': { version: PromptVersion }; 'prompt-delete': { id: string }; choice: { choice: (Choice & { at: string }) | null }; 'choice-save': { choice: Choice & { at: string } } };
export type Requests = { options: Record<string, never>; transcribe: FormData; feedback: FeedbackRequest; prompts: Record<string, never>; 'prompt-save': PromptSaveRequest; 'prompt-delete': { id: string }; choice: Record<string, never>; 'choice-save': Choice };
