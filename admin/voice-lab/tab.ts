// What a tab of the Voice lab page gets and gives (docs/product/voice-lab/CONTRACT.md). Types only: shared by both builders, changed by neither alone.
import type { Answers, Choice, Do, Feedback, FeedbackInput, Inputs, LabError, Left, Marked, Pcm, Quality, Recording, Requests, Result, Sent, Transcript } from '../../supabase/functions/_shared/voice-lab/contract.ts';

export type Kept = { id: string; /** ISO time. */ at: string };
export type KeptRecording = Kept & { recorder: string; /** False until Stop: offered again after a crash. */ whole: boolean; quality: Quality | null };
export type Rating = { is: 'good' | 'ok' | 'bad' | null; /** Stays on the device. */ note: string };
/** Written by tab b with `corrected` null, `changed` 0, `marked` empty and no `work`; afterwards only tabs c and d change these. */
export type KeptTranscript = Kept & Rating & { recording: string; /** Words that came while somebody talked; false: the final run over the whole recording. */ live: boolean; result: Result<Transcript>; engine: string; /** What was really said, when typed. */ truth: string | null; /** The whole text after the founder's corrections. */ corrected: string | null; changed: number;
  /** One for each of result.words, same order, or empty. Accepting a word does not change it, so the marking can still be judged. */ marked: Marked[];
  /** Tabs c and d alone read and write this (type Work in review/desk.ts): steps for undo and times, the child of each line, second engine, strictness. The store keeps it whole. It stays on the device. */ work?: unknown };
export type KeptFeedback = Kept & Rating & { transcript: string; engine: string;
  /** Set when the run starts, by comparing texts: input.instruction null = the original, id null; the text of a saved version = its id; any other text = id null, name "Edited, not saved", and it cannot be saved as a choice. */ prompt: { id: string | null; name: string }; input: FeedbackInput; result: Result<Feedback>; /** Also of a run that failed. */ sent: Sent[] };
export type Tables = { recordings: KeptRecording; transcripts: KeptTranscript; feedback: KeptFeedback };
/** The one store on the device. Deleting a recording deletes its sound, transcripts and feedback. */
export interface Store {
  put<K extends keyof Tables>(table: K, row: Tables[K]): Promise<void>; get<K extends keyof Tables>(table: K, id: string): Promise<Tables[K] | null>;
  /** Changes a row in one step, so two changes in the same moment both stay: `to` gets the row as it stands and gives it back at once. Null, and nothing is written: the row is gone. */ change<K extends keyof Tables>(table: K, id: string, to: (now: Tables[K]) => Tables[K]): Promise<Tables[K] | null>; /** Newest first. */ all<K extends keyof Tables>(table: K): Promise<Tables[K][]>;
  /** The recording as WAV, joined from its pieces. */ sound(recording: string): Promise<Uint8Array>; remove(table: keyof Tables, id: string): Promise<void>; clear(): Promise<void>;
}
export interface Lab {
  inputs(): Inputs; /** Ask before the names go to our server: why the list on the screen cannot be used (inputs() then still holds the one before it), and the box "My inputs" opens at it. Empty: it can. */ namesFault(): string;
  store: Store; left(): Left | null; online(): boolean;
  /** The only way to the server: signs in, gives up in time, turns every failure into a LabError. */ ask<K extends Do>(what: K, body: Requests[K], signal?: AbortSignal): Promise<Result<Answers[K]>>;
  /** The recording in use: the newest one until `use` says another; null: none. */ recording(): KeptRecording | null;
  /** The transcript in use, always a good, final (not live) one of the recording in use; null: none yet. Without a choice: the first that succeeded. */ transcript(): KeptTranscript | null;
  /** A transcript brings its recording with it. A recording takes its own transcript or null. Kept on the device; tells `changed`. */ use(what: { recording: string } | { transcript: string }): void;
  /** The only way to the microphone, for tabs a and b (built by B1). It stores sound while somebody talks, stops by itself at LAB.seconds, writes the quality report and makes the recording the one in use. One at a time.
   *  `piece`: for live words. `ended`: once, only when nobody pressed Stop; all that was heard is already stored. recording.stop() resolves when everything is stored, so store.sound(id) is whole. Recorder null: the chosen one, else standard. */
  record(recorder: string | null, on: { piece?(p: Pcm): void; level?(loud: number): void; ended(why: 'taken' | 'full-length' | 'left' | LabError): void }): Promise<Result<{ id: string; recording: Recording }>>;
  /** One message at the top, read out by a screen reader. */ say(text: string, good?: boolean): void; choose(part: Partial<Choice>): void; /** What was chosen on this device so far. */ choice(): Partial<Choice>;
  /** Told after inputs, transcript, limits or store have changed. */ changed(then: () => void): void;
}
/** When another tab is shown, at sign-out and at pagehide the page sends the Event 'leave' to `host`: stop live hearing and playing. Runs go on; an open recording is stopped and kept. */
export type Tab = { id: 'record' | 'live' | 'review' | 'doubt' | 'feedback' | 'results'; name: string; mount(host: HTMLElement, lab: Lab): void; /** Shown again. */ show?(): void; };
