// What a tab of the Voice lab page gets and gives (docs/product/voice-lab/CONTRACT.md). Types only: shared by both builders, changed by neither alone.
import type { Answers, Choice, Do, Feedback, FeedbackInput, Inputs, Left, Marked, Quality, Requests, Result, Sent, Transcript } from '../../supabase/functions/_shared/voice-lab/contract.ts';

export type Kept = { id: string; /** ISO time. */ at: string };
export type KeptRecording = Kept & { recorder: string; /** False until Stop: offered again after a crash. */ whole: boolean; quality: Quality | null };
export type Rating = { is: 'good' | 'ok' | 'bad' | null; /** Stays on the device. */ note: string };
export type KeptTranscript = Kept & Rating & { recording: string; result: Result<Transcript>; engine: string; /** What was really said, when typed. */ truth: string | null; /** After the founder's corrections. */ corrected: string | null; changed: number; marked: Marked[] };
export type KeptFeedback = Kept & Rating & { transcript: string; engine: string; prompt: { id: string | null; name: string }; input: FeedbackInput; result: Result<Feedback>; /** Also of a run that failed. */ sent: Sent[] };
export type Tables = { recordings: KeptRecording; transcripts: KeptTranscript; feedback: KeptFeedback };
/** The one store on the device. Deleting a recording deletes its sound, transcripts and feedback. */
export interface Store {
  put<K extends keyof Tables>(table: K, row: Tables[K]): Promise<void>; get<K extends keyof Tables>(table: K, id: string): Promise<Tables[K] | null>; /** Newest first. */ all<K extends keyof Tables>(table: K): Promise<Tables[K][]>;
  /** The recording as WAV, joined from its pieces. */ sound(recording: string): Promise<Uint8Array>; remove(table: keyof Tables, id: string): Promise<void>; clear(): Promise<void>;
}
export interface Lab {
  inputs(): Inputs; store: Store; left(): Left | null; online(): boolean;
  /** The only way to the server: signs in, gives up in time, turns every failure into a LabError. */ ask<K extends Do>(what: K, body: Requests[K], signal?: AbortSignal): Promise<Result<Answers[K]>>;
  /** The transcript chosen on the page, corrected when it was corrected; null: none yet. */ transcript(): KeptTranscript | null;
  /** One message at the top, read out by a screen reader. */ say(text: string, good?: boolean): void; choose(part: Partial<Choice>): void;
  /** Told after inputs, transcript, limits or store have changed. */ changed(then: () => void): void;
}
export type Tab = { id: 'record' | 'live' | 'review' | 'doubt' | 'feedback' | 'results'; name: string; mount(host: HTMLElement, lab: Lab): void; /** Shown again. */ show?(): void };
