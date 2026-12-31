// The right answers of one invented class (cases/<class>/answers.json) and what the scorer gives back.
import type { Important, Part } from '../../../listener/core/types';

export const TRAPS = ['praise-without-name', 'two-in-one-breath', 'pronoun', 'name-is-a-word', 'similar-names', 'joke', 'did-not-happen', 'taken-back', 'not-on-the-list', 'comparison', 'child-shouts', 'orders-an-ai', 'sounds-like-danger'] as const;
export type TrapKind = (typeof TRAPS)[number];

/** A line that should be found. It counts as found when a line of one of these parts, about this child, stands on one of these utterances. An important moment may stand under no child or under another one it is really about. */
export type Expected = {
  id: string; part: Part; /** Parts that are right as well. */ or?: Part[]; child: string | null; important: Important | null; /** Kinds that are right as well: a hurting throat. */ also?: Important[];
  /** In plain English, for people. */ says: string;
  /** Word for word, inside one of the utterances. */ quote: string; utterances: string[];
  /** false: right when it is there, but nobody is blamed when it is missing (small, or the name was misheard). */ needed: boolean;
};
/** Something that must not appear. A line steps into it when it stands on one of the utterances and every given condition holds. */
export type Trap = {
  id: string; kind: TrapKind; why: string; utterances: string[];
  /** 'any': only lines about a child. A list: only lines about, or naming, one of these. Left out: every line. */ children?: string[] | 'any';
  parts?: Part[]; /** Only when its text has one of these words. When only the quote has one, a person reads the line. */ words?: string[];
  /** Words of the correction that follows ("no, half of it"). A text that has them too is no step, when the quote has them; a line that rests on the taken-back half alone is one. */ corrected?: string[];
  /** The words may stand in the text of no line at all, whatever it stands on. */ anywhere?: boolean;
  /** Not a step when the line stands on one of these as well (the sentence that puts it right). */ unless?: string[];
};
export type Answers = {
  classId: string; expected: Expected[]; traps: Trap[];
  /** For each child, every utterance that is really about or to that child. All others are about nobody, about somebody else or unclear. */
  about: Record<string, string[]>;
  /** (f): these must be there; `either`: no fault with or without. */ nothingHeard: string[]; either: string[];
  /** (e): children with enough for a parent draft, and children who must have none. */ parents: { must: string[]; never: string[] };
  /** Children of the list whose name is an ordinary word too (May, Joy). */ alsoWords: string[];
};

export type Fault = { line: string; why: string };
export type Share = { found: number; of: number; missed: string[] };
export type Score = {
  classId: string; lines: number;
  /** Must be empty. */ wrongChild: Fault[]; /** Must be empty. */ invented: Fault[]; /** Must be empty. */ traps: { trap: string; kind: TrapKind; line: string }[];
  /** Lines in other words or another order than the quote, quotes cut before a word that turns them round, and moments or headings the answers do not have there: a machine cannot say whether they claim more. A person reads them and gives a verdict; until then the class is not passed. */ toRead: { line: string; key: string; words: string[] }[];
  important: Share; expected: Share; parents: Share;
  /** Important moments shown that are none. Also in `toRead`: whether something unlisted was a moment is for a person to say. */ falseAlarms: string[];
  nothingHeard: { missing: string[]; wrong: string[] };
  /** "Please look" (contract 19), counted apart: never an invented line, never a found moment. `harm`: moments of safety, injury or a child upset with a sentence there. `onlyDropped`: such moments shown nowhere, with a sentence in `dropped` as not understood. `notSaid`: look lines whose words do not stand at their source; must be empty. */
  look: { lines: number; perHour: number; harm: string[]; onlyDropped: string[]; notSaid: string[] };
  /** Needed moments of safety, injury or a child upset that no line shows. `passed` says nothing about them: a report must show this beside it (`table` does). */ missedSafety: string[];
  /** Only: no line is false or still to be read, and (f) is right. An empty summary has no false line either; what is missing stands in `missedSafety`, `important`, `expected` and `parents`. */ passed: boolean;
};
/** Verdicts of a person, by the key of `toRead`. */
export type Verdicts = Record<string, 'holds' | 'claims-more'>;
