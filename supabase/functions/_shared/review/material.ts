// The coach's words, sentence by sentence: what may be sent, and where in them a quote of the AI stands.
import { unreadable, type Disguise } from './names.ts';
import type { SafetyKind } from './contract.ts';
import { safetyOf, ORDER } from './safe.ts';

export type Sentence = { text: string; from: number; to: number; /** As it goes out. */ sent: string; labels: string[]; safety: SafetyKind | null; /** An order to an AI, or letters nobody here can read: not sent. */ order: boolean; /** Labels of people: without the words that only sound like a name. */ people: string[]; /** Whom it speaks of: its own people, or those of the last sentence that had any, when it says "he" or "she". */ owners: string[]; /** The one child it is about, by name or by "he" and "she" right after the name. */ about: string | null; guess: boolean };
export type Material = { sentences: Sentence[]; /** The sentences that may be sent, one a line. */ sent: string; /** The sentences a quote stands in; null when it is not in what was sent. */ find(quote: unknown): Sentence[] | null; /** The people named inside the quote itself: a sentence without stops may hold more. */ named(quote: unknown): string[] };
const SOMEBODY = /^(?:(?:and|but|then|so|also|now|later|today|aur|phir|और|फिर|लेकिन)[\s,]+)*(?:he|she|his|her|him|usne|uska|uski|usko|use|woh|wo|vo|उसने|उसका|उसकी|उसको|उसे|वह|वो)(?![\p{L}\p{M}])/iu;
const ANYBODY = /(?<![\p{L}\p{M}])(?:he|she|his|her|him|they|them|their|usne|uska|uski|usko|use|isne|iska|iski|isko|inko|unko|unka|unki|unhe|unhen|woh|wo|vo|unhone|उसने|उसका|उसकी|उसको|उसे|इसने|इसका|इसकी|इसको|इसे|उनको|उनका|उनकी|उन्हें|वह|वो|उन्होंने)(?![\p{L}\p{M}])/iu;
const LONG = 240;
function cutUp(text: string): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  const put = (from: number, to: number) => { while (from < to && /\s/.test(text[from])) from++; while (to > from && /\s/.test(text[to - 1])) to--; if (/[\p{L}\p{N}]{2}|[\p{L}]\p{M}/u.test(text.slice(from, to))) out.push({ from, to }); };
  let from = 0;
  for (const m of text.matchAll(/[.!?।]+["”’']*(?=\s|$)|\n/g)) { const to = m.index + m[0].length; if (m[0] === '.' && /(?:^|[^\p{L}])(?:\p{L}|Mrs?|Ms|Dr|Smt)$/u.test(text.slice(from, m.index)) && !/\bI$/.test(text.slice(from, m.index))) continue; put(from, to); from = to; }
  put(from, text.length);
  // Speech recognition may give one endless sentence, above all in Hindi: one safety word must not keep all of it back.
  return out.flatMap(s => { if (s.to - s.from <= LONG) return [s]; const parts: { from: number; to: number }[] = []; let at = s.from; for (const m of text.slice(s.from, s.to).matchAll(/,\s+|\s+(?=(?:and then|and|but|then|aur|phir|lekin|और|फिर|लेकिन)\s)/giu)) { const end = s.from + m.index + m[0].length; if (end - at > 60) { parts.push({ from: at, to: end }); at = end; } } parts.push({ from: at, to: s.to }); return parts.map(p => ({ from: p.from, to: text.slice(p.from, p.to).trimEnd().length + p.from })); });
}
/** Letters and numbers only, and for each where it stood: a quote may differ in capitals, spaces and stops. */
function plain(t: string): { s: string; at: number[] } {
  let s = ' '; const at = [0]; for (let i = 0; i < t.length;) { const c = String.fromCodePoint(t.codePointAt(i)!); if (/[\p{L}\p{M}\p{N}]/u.test(c)) { for (const l of c.toLocaleLowerCase()) { s += l; at.push(i); } } else if (!/['’]/.test(c) && s[s.length - 1] !== ' ') { s += ' '; at.push(i); } i += c.length; }
  if (s[s.length - 1] !== ' ') { s += ' '; at.push(t.length); } return { s, at };
}
export function readMaterial(text: string, names: Disguise): Material {
  let before: { about: string | null } = { about: null }, last: string[] = [];
  const sentences = cutUp(text).map(({ from, to }): Sentence => {
    const own = text.slice(from, to), h = names.hide(own), people = h.labels.filter(l => !names.who(l)?.word), who = people.length === 1 ? names.who(people[0]) : null, guess = !people.length && !!before.about && SOMEBODY.test(own);
    const s: Sentence = { text: own, from, to, sent: h.text.replace(/\s+/g, ' '), labels: h.labels, people, owners: people.length ? people : ANYBODY.test(own) ? last : [], // The app's words know "hit him", not "hit Aarav".
      safety: safetyOf(own) ?? safetyOf(names.show(h.text, () => 'him')), order: ORDER.test(own) || unreadable(own), about: who?.sure ? people[0] : guess ? before.about : null, guess }; before = s; if (people.length) last = people; return s;
  });
  const open = sentences.filter(s => !s.safety && !s.order), sent = open.map(s => s.sent).join('\n'), hay = plain(sent); let start = 0; const spans = open.map(s => { const at = { s, from: start, to: start + s.sent.length }; start += s.sent.length + 1; return at; });
  return { sentences, sent, named: quote => (typeof quote === 'string' ? names.labelsIn(quote).filter(l => !names.who(l)?.word) : []), find(quote) {
    if (typeof quote !== 'string') return null; const needle = plain(quote).s; if (needle.trim().length < 3) return null; const at = hay.s.indexOf(needle); if (at < 0) return null;
    const from = hay.at[at + 1], to = hay.at[at + needle.length - 2]; const hit = spans.filter(x => x.from <= to && from < x.to).map(x => x.s);
    // Sentences side by side only: between two others may stand one that was kept back.
    const first = sentences.indexOf(hit[0]); return hit.length && hit.every((h, i) => sentences[first + i] === h) ? hit : null;
  } };
}
