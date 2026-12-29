// What Record anything's first step hands to Check and choose, and what the coach decides there (V6.6-CHG-34). Agreed with lane D (P345). Pure.
import type { SafetyKind, SkillValue } from '../../../contracts/classReview';

/** One recording in memory. `id` is made when it is recorded and becomes the capture id. Nothing of it is on a server. */
export type Taken = {
  id: string; mode: 'audio' | 'video' | 'photo' | 'file' | 'text';
  /** The original. null: written, or lost when the page closed. */ blob: Blob | null;
  /** The address of a photo or video in memory; whoever made it takes it away again. */ uri: string | null;
  /** What may stay on the phone: the recording, a chosen sound file or PDF. Of a video only its sound, null while that is taken out or when it could not be. */ sound: Blob | null;
  seconds: number | null; fromFile: boolean; fileName?: string;
  /** The original is gone, the coach's words are still here. */ lost?: boolean;
  /** The browser's words, where the coach switched that on: in a video what was said, else what the coach said. */ said?: string; words?: string;
};
export type Act = { key: string; name: string };
export type Skill = { skill: string; value: SkillValue };
/** A key point, or an idea for the next class, that AI wrote and the coach checks. */
export type Point = {
  id: string; body: string; source: 'ai_saw' | 'ai_heard' | 'ai_idea'; /** Second of the video. */ at: number | null; /** The words heard, or the point an idea follows from. */ quote: string;
  student: string | null; /** The child is taken from the words, not without doubt: marked, and taken off with one tap. */ guess?: boolean; /** The mark was on the screen. */ seen?: boolean; skills: Skill[]; on: boolean; edited: boolean; safety: SafetyKind | null;
};
export type Purpose = 'class' | 'student' | 'me' | 'keep' | 'review';
/** Everything the coach chose and wrote. Plain data without the picture or the sound, so an unfinished draft may hold it. */
export type CheckValues = {
  purpose: Purpose | ''; activity: Act | null; who: string[]; /** No child can be seen. */ none: boolean;
  words: string; /** What was said in a video: shown to the coach, never saved. */ said: string; title: string; /** The part of `words` and the title that AI wrote. */ aiWords: string; aiTitle: string; /** What the coach took over from `said` into `words`. */ saidWords?: string;
  points: Point[]; skills: Skill[]; /** Count the skills of the key points in progress over time. */ progress: boolean;
  /** Keep the sound on this phone. null: not touched, so the usual answer counts. */ keep: boolean | null; /** The coach confirmed the agreement of everybody who can be heard. */ agreed: boolean;
  /** Lane G's own answers for sharing a picture; null: off. Never the picture itself. */ share: unknown;
};
export type Kid = { id: string; name: string; /** As the screen says it, where two share a name. */ shown: string };
/** What the class gives the check: its children, activities and skills. */
export type Around = {
  /** null: no class to link it to. */ class: { sessionId: string; batchId: string; name: string; startsAt: string; /** This coach has saved its review. */ reviewed: boolean } | null;
  /** Of the class, those who were there first; without a class all the coach teaches. */ kids: Kid[]; activities: Act[]; skills: string[]; /** The course those skills belong to. */ pack: string | null;
  /** The class review opened it: the answer goes back there. */ fromReview: boolean; /** Neither the server nor Home could say anything about the classes. */ unread?: boolean;
};
/** What a parent said. `unknown`: it could not be asked, which counts as no. `asking`: the answer is on its way, and nothing is saved before it. */
export type Agreement = 'yes' | 'no' | 'unknown' | 'asking';
