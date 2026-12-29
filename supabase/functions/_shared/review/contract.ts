// What the app sends to the three V6.6 functions review-words, review-sort and moment-notes, and what comes back (10-V6.6-CHANGES 4.3, 4.4, 6.4, 6.5).
// supabase/functions/_shared/review/contract.ts is this file, byte for byte: an Edge Function cannot reach into src (tests/v66-ai-contract.test.ts).
// Nothing here is kept or logged by the server. The coach checks every line; nothing is saved before Save.

/** All three take POST with the coach's own sign-in. review-words and moment-notes take a form, review-sort takes JSON. */
export const REVIEW_FUNCTIONS = { words: 'review-words', sort: 'review-sort', moment: 'moment-notes' } as const;

export const LIMITS = {
  /** Sound, in bytes and seconds. A longer file has to be cut on the phone. */
  audioBytes: 5 * 1024 * 1024, audioSeconds: 190,
  /** Stills of a video: at most three (early, middle, late), JPEG, longest side 1080. */
  pictures: 3, pictureBytes: 1024 * 1024, pictureSide: 1080,
  /** Characters of the coach's words in one question. */
  words: 6000, /** Over so many letters a note is long: another service is asked first, and it goes out in two parts, side by side. What is not back in time stands in `rest`. */ longWords: 300, name: 100, names: 6, children: 80, others: 300, activities: 40, skills: 60, label: 160, skill: 80,
  /** Characters of what comes back, as the database keeps them. */
  line: 300, quote: 500, title: 60, lines: 40, ideas: 4, skillsOfLine: 8, story: 5, points: 5, momentIdeas: 2,
} as const;

/** The server has answered before this, whatever happens. The app gives up a second later (src/auth/requestBudget.ts needs these). */
export const SERVER_MS = { words: 40_000, sort: 14_000, moment: 40_000 } as const;
export const APP_WAITS_MS = { words: 45_000, sort: 15_000, moment: 45_000 } as const;
/** How long the app waits for review-sort: 15 seconds for every length (6.4). A long note is asked in parts, side by side; what is late comes back in `rest`. */
export const sortWaitMs = (_words: string): number => APP_WAITS_MS.sort;

export const ERRORS = {
  METHOD: 405,
  /** Not signed in. */ SIGN_IN: 401,
  /** Not a coach of this academy, or a child who is not in it. */ NOT_YOURS: 403,
  /** Switched off on the server. The app uses its fixed rules, or the coach writes. */ OFF: 503,
  /** Switched on, but no service may be asked: no key, or zero data retention is not confirmed. For the coach the same as OFF. */ SETUP: 503,
  /** The request is not as described here. */ INVALID: 400,
  /** Sound over 5 MB, more than 3 pictures, or a picture over 1 MB. */ TOO_LARGE: 413,
  /** Sound over the longest time. */ TOO_LONG: 413,
  /** Not a sound: also a video. */ NOT_SOUND: 415,
  /** Not a JPEG, or larger than 1080: also a video or a sound. */ NOT_PICTURE: 415,
  /** Nobody said who can be seen. */ WHO: 422,
  /** A child who can be seen has no agreement for AI notes (allow_ai_notes). */ NO_AGREEMENT: 403,
  /** The coach's own limit of the day is used up. */ LIMIT: 429,
  /** Nothing was said in the recording. */ NO_WORDS: 422,
  /** The service is full or slow. */ BUSY: 503,
  /** The service failed, or nothing of its answer could be used. */ PROVIDER: 502,
  /** Our own check could not be made: nothing was sent on. */ UNAVAILABLE: 502,
} as const;
export type ReviewAiError = keyof typeof ERRORS;
export type ErrorAnswer = { code: ReviewAiError };

/** A child of the class. `names`: the full name first, then other spellings and nicknames the app knows. Names stay on our server; the service reads "Child A". */
export type AiChild = { id: string; names: string[] };
/** `key` is activity_key of class_notes. */
export type AiActivity = { key: string; name: string };
/** The value of class_note_skills: going well, needs practice. */
export type AiSkill = { skill: string; value: 'up' | 'work' };

/* ---------- review-words: sound to words ---------- */
/** Form fields: `academy`; `audio` (the file); for the sound of a video also `moment`, JSON of MomentWho: the same agreement counts as for its pictures. */
export type MomentWho = { visible: string[]; none: boolean };
export type WordsPart = { /** Second in the recording. */ at: number; text: string; /** Words only one of two listeners heard, as they stand in `text`: shown to the coach as unsure. */ unsure?: string[]; /** What only the other listener heard, behind so many words of `text`: shown on that line. */ also?: { after: number; text: string }[] };
/** `text` is the parts joined with one space. A service may leave words out without a sign, above all in long recordings: never show it as complete. The coach reads and corrects it before notes are made. */
export type WordsAnswer = { text: string; parts: WordsPart[] };

/* ---------- review-sort: words to lines ---------- */
export type SortRequest = {
  academy: string; words: string; way: 'said' | 'wrote';
  children: AiChild[];
  /** Other people whose names must not go out: the coach, helpers. The server adds every child of the academy by itself. */
  others?: string[];
  activities: AiActivity[];
  /** The words the class tracks. An answer uses only these, "Confidence", "Focus" and "Engagement". */
  skills: string[];
};
export const SKILLS_ALWAYS = ['Confidence', 'Focus', 'Engagement'] as const;
export const THEMES = ['Explaining for too long', 'Turns for every child', 'Timing', 'What went well'] as const;
export type Theme = (typeof THEMES)[number];
/** SAFETY_KINDS of classReview.ts and SAFETY_FLAGS of voice-draft/splitByChild.ts. */
export type SafetyKind = 'injury' | 'distress' | 'harm' | 'disclosure';
export type Section = 'class' | 'student' | 'you' | 'next';
export type SortLine = {
  /** "l0", "l1": only to find the line an idea came from. */ id: string;
  section: Section;
  /** What the screen shows. On a child's line no other child is named: "a classmate". */ text: string;
  /** The coach's exact words: words.slice(from, to). May hold another child's name (V6-GAP-22). Show it beside every line made from sound (`way` said): the machine may have heard another word. */ quote: string; from: number; to: number;
  /** One child, only on section student. Without `guess` there is no doubt: the listed name stands in the words letter for letter, with a capital (typed words: also without), at most with ko, ne, ka, ki, ke, se or 's; a name that is also a word (Khushi, Diya, Joy) only with a capital where a person stands; no other child of this class has a name that sounds the same; that child does it, and the words speak of nobody else, also not as "he" or "she". */ student: string | null;
  /** The child in `student` is the only one of the class who fits, but not without doubt: a name that is also a word in small or Hindi letters, another spelling (`unknown` holds it as said), "he" or "she" right after the name, or other people in the same words. The line stands on that child with V6's mark; the coach sees the exact words and changes it with one tap. */ guess: boolean;
  /** Section student without `student`: ask who it is and offer these ids first. Two or more children fit; somebody is named who is not in the class (`unknown`, then often nobody here); the named child is not the one who does it ("The child behind Rehan", "Rehan's mother"); or it is a safety line, which never goes to a child by itself. */ ask: string[]; /** The word as said, when nobody on the list is spelled so. */ unknown: string | null;
  activity: string | null; worked: boolean | null; skills: AiSkill[]; theme: Theme | null;
  /** A safety word: only for the coach. Never an idea, never in a message to a parent. Such a sentence is not sent to the service. */ safety: SafetyKind | null;
};
/** `line` is the id of the line it follows from. Never ticked in advance. */
export type SortIdea = { text: string; line: string };
/** `rest`: sentences nothing was made of, in the coach's exact words. The app sorts them with its fixed rules, so that nothing the coach said is lost. */
export type SortAnswer = { lines: SortLine[]; ideas: SortIdea[]; rest: { quote: string; from: number; to: number }[] };

/* ---------- moment-notes: stills to notes ---------- */
/** Form fields: `request`, JSON of this; `picture`, one to three times, in the order of `at`. */
export type MomentRequest = {
  academy: string;
  /** Second of the video at which each picture was taken, one for each picture. */ at: number[]; seconds: number;
  /** Words heard in the video, and what the coach typed. */ said: string; wrote: string;
  subject: string; theme: string; activity: AiActivity | null; skills: string[];
  children: AiChild[]; others?: string[];
  /** Ids of the children who can be seen, as the coach said; or none: true. */ visible: string[]; none: boolean;
};
export type MomentPoint = {
  text: string; source: 'ai_saw' | 'ai_heard';
  /** Second in the video, for what was seen. */ at: number | null;
  /** The exact words, for what was heard. */ quote: string;
  /** The child in the words, as `student` of a SortLine; also the only child who can be seen, when the words name nobody. */ student: string | null; /** As in a SortLine: show the mark and the words. Null `student`: nobody, or not certain enough even for a guess. */ guess?: boolean; skills: AiSkill[]; safety: SafetyKind | null;
};
/** `point` is the place in `points`. Never ticked in advance. */
export type MomentAnswer = { title: string; story: { at: number; text: string }[]; points: MomentPoint[]; ideas: { text: string; point: number }[] };

/** The second at which a line was said: `from` of the line, and the parts that made the words. Null when the words were changed since. */
export function secondOf(answer: WordsAnswer, words: string, from: number): number | null {
  if (words !== answer.text) return null;
  let end = 0, at: number | null = null;
  for (const p of answer.parts) { if (from >= end) at = p.at; end += p.text.length + 1; }
  return at;
}
