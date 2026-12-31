// The ninth door of the Voice lab's server, class-summary: what the phone of the Class listener and the server say to each other (docs/product/class-listener/CONTRACT.md, decision 8).
// The shapes are those of listener/core/types.ts; a test holds the two together. Types, limits and an estimate only, so that the phone may use this file: no service and no address stands here.
import type { Language } from './contract.ts';

/** Beside DO, not in it: the eight doors of the Admin page stay as they are. */
export const CLASS_DOOR = 'class-summary';
export const CLASS_ENGINES = ['cloudflare-feedback', 'groq-feedback'] as const;
export type ClassEngine = (typeof CLASS_ENGINES)[number];
/** Important moments are not here: they come from the rules on the phone, never from an AI. */
export const CLASS_PARTS = ['done', 'worked', 'hard', 'child', 'next', 'parent'] as const;
export type ClassPart = (typeof CLASS_PARTS)[number];

/** Names are hidden on the phone already: `children` holds labels only. `n` is the passage's number; the phone keeps which seconds belong to it. */
export type ClassRequest = { engine: ClassEngine; language: Language; subject: string; plan: string; skills: string[]; children: string[]; passages: { n: number; text: string }[]; instruction: string | null };
export type ClassLine = { part: ClassPart; child: string | null; text: string; quote: string; n: number };
export type ClassDropped = { text: string; why: string };
/** `sent`: the body as it left the server, not a second making of it. `left`: of the service that was asked. */
export type ClassAnswer = { ok: true; engine: string; lines: ClassLine[]; dropped: ClassDropped[]; sent: string; ms: number; left: number };

export const CLASS = {
  /** The whole question: instruction, passages and form. */ tokensIn: 4500, /** Silent thinking included. */ tokensOut: 3000, /** Words in a quote; the screen shows the whole passage beside it. */ quoteWords: 12,
  passages: 200, passageLetters: 500, planLetters: 500, line: 300, /** More lines than this in an answer are not read. */ lines: 60, label: /^Child [A-Z]{1,2}$/,
} as const;

/** In `dropped` with an empty text: the answer was cut off, its complete lines were kept, and the rules on the phone fill the rest. */
export const CLASS_CUT = 'The answer was cut off; its complete lines were kept';

/** About how many tokens a service counts, rather too many than too few: measured against the o200k list of words, 31 Dec 2026 (tests/class-listener/summary/server.test.ts). */
export function tokensOf(text: string): number {
  const other = (text.match(/[^\x00-\x7F]/g) ?? []).length, marks = (text.match(/[^A-Za-z\s\x80-\uFFFF]/g) ?? []).length;
  return Math.ceil((text.length - other - marks) / 3 + marks / 1.6 + other / 1.8);
}
