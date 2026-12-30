// The Voice lab's look at what an AI, or the fixed rules, made of a transcript: only a line whose words were said, about the child it is about, comes through (docs/product/voice-lab/CONTRACT.md, section 5).
// Names, sentences, harm and "who is meant" are the live app's own code (../review); nothing here is a second copy. Used by the server and by the page.
import { disguise, unreadable, type Disguise } from '../review/names.ts';
import { readMaterial, type Material, type Place } from '../review/material.ts';
import { leads, onlyWith } from '../review/doer.ts';
import { capital, cleanLine, forbidden, harmless, list, numbersSaid, ORDER, safetyOf } from '../review/safe.ts';
import { forChild } from '../review/sort.ts';
import { LIMITS } from '../review/contract.ts';
import { LAB, type Dropped, type Feedback, type FeedbackLine, type Inputs, type Part, type Withheld } from './contract.ts';

export const PARTS = ['coach', 'parent', 'children', 'next', 'unsure'] as const satisfies readonly Part[];
/** `given`: all that was said or typed; a name in an answer must stand there. `about`: the inputs with names hidden, as they may go out. */
export type Ready = { words: string; names: Disguise; said: Material; given: string; withheld: Withheld[]; about: { subject: string; class: string; ages: string; skills: string[] } };
export function readyFor(words: string, inputs: Inputs): Ready {
  // Subject and skills are nobody's name when they stand in the words; a listed name in them is hidden all the same.
  const names = disguise(inputs.names.map((n, i) => ({ id: String(i), names: [n] })), [], [inputs.subject, ...inputs.skills]), said = readMaterial(words, names), withheld: Withheld[] = said.sentences.flatMap((s): Withheld[] => (s.safety ? [{ quote: s.text, why: 'SAFETY' }] : s.order ? [{ quote: s.text, why: 'ORDER' }] : []));
  const clear = (t: string): string => { if (!t.trim()) return ''; if (unreadable(t) || !harmless(t)) { withheld.push({ quote: t, why: 'ORDER' }); return ''; } return names.hide(t).text; };
  const about = { subject: clear(inputs.subject), class: clear(inputs.className), ages: clear(inputs.ages), skills: inputs.skills.map(clear).filter(Boolean) };
  return { words, names, said, given: [words, inputs.subject, inputs.className, inputs.ages, ...inputs.skills].join(' '), withheld, about };
}

const LABEL = 'Child [A-Z]{1,2}(?![A-Za-z])', AND = '(?:\\s*,\\s*(?:and\\s+|aur\\s+|और\\s+)?|\\s+(?:and|aur|और)\\s+)';
/** Beside `forbidden`, which knows "better than others": here a child may be held against another by the label. */
const COMPARED = new RegExp(`\\b(?:than|unlike|compared (?:to|with)|as \\p{L}+ as|not as \\p{L}+ as)\\s+(?:the\\s+|all\\s+|any\\s+|most\\s+)*(?:${LABEL}|others?|rest|class\\w*|child\\w*|kids?|friends?|everyone|anyone|group)`, 'iu');
/** "Child A and Child B danced": the two stand together, so the words belong to each. */
const together = (text: string, a: string, b: string): boolean => [...text.matchAll(new RegExp(`${LABEL}(?:${AND}${LABEL})+`, 'gu'))].some(m => { const all: string[] = m[0].match(new RegExp(LABEL, 'g')) ?? []; return all.includes(a) && all.includes(b); });
/** Whether these words are about this child: the live app's rule, and stricter where one quote holds what several children did. */
function isAbout({ said }: Ready, place: Place, quote: string, label: string): boolean {
  const at = place.at, named = at.some(s => s.labels.includes(label)), guess = !named && at.length === 1 && at[0].guess && at[0].about === label; if (!named && !guess) return false;
  if (named && onlyWith(place.scope, label)) return false; if (named && said.named(quote).some(x => x !== label && leads(place.scope, x) && !together(place.scope, label, x))) return false;
  return said.standing(place, label) !== 'ask';
}

/** Where the words of a line stand. A label or one loose word stands in many sentences and proves nothing, unless it is a whole sentence; of several sentences with the same words only the one that is about the child counts. */
function sourceOf(r: Ready, quote: string, child: string | null): Place | null {
  const { said } = r, open = said.sentences.filter(s => !s.safety && !s.order), wordsOf = (t: string) => t.replace(new RegExp(LABEL, 'g'), ' ').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], own = wordsOf(quote).length;
  const hits = open.flatMap(s => { const place = said.find(quote, [s]); return place ? [{ s, place }] : []; }); if (!hits.length) return said.find(quote); if (own < 2 && !hits.some(h => wordsOf(h.s.sent).length === own)) return null;
  const mine = child ? hits.filter(h => isAbout(r, h.place, quote, child)) : hits, fit = mine.length ? mine : hits; return fit.every(h => h.s.sent === fit[0].s.sent) ? fit[0].place : null;
}

type Checked = Record<Part, FeedbackLine[]> & { dropped: Dropped[] };
/** `own`: the line is the speaker's own words (the fixed rules), so it may stand in Hindi letters. */
function checkLine(r: Ready, part: Part, l: Record<string, unknown>, own: boolean): FeedbackLine | Dropped['why'] {
  const { names, said } = r, raw = typeof l.text === 'string' ? l.text.replace(/\s+/g, ' ').trim() : '', quote = typeof l.quote === 'string' ? l.quote : ''; if (!/\p{L}[\p{L}\p{M}]/u.test(raw) || raw.length > LAB.lineLetters) return 'FORM';
  if (forbidden(raw) || COMPARED.test(raw) || safetyOf(raw)) return 'FORBIDDEN'; const text = own && !ORDER.test(raw) ? raw : cleanLine(raw, LAB.lineLetters); if (!text) return 'FORM';
  const place = sourceOf(r, quote, part === 'children' && typeof l.child === 'string' ? l.child.trim() : null); if (!place) return 'NO_SOURCE'; const at = place.at, from = at[0].from, to = at[at.length - 1].to, source = r.words.slice(from, to); if (source.length > LIMITS.quote) return 'NO_SOURCE';
  if (!own && names.strays(text, r.given)) return 'NAME'; if (!numbersSaid(text.replace(new RegExp(LABEL, 'g'), ''), source)) return 'NO_SOURCE';
  const inText = names.labelsIn(text), known = (x: string) => !!names.who(x)?.ids.length, unknown = (x: string) => !known(x) && !names.who(x)?.word; const line = { quote: source, from, to }, stop = (s: string) => (/[.!?।…]$/.test(s) ? s : `${s}.`);
  if (part === 'children') {
    const label = typeof l.child === 'string' ? l.child.trim() : ''; if (!label) return 'WRONG_CHILD'; if (unknown(label)) return 'UNKNOWN_CHILD'; const who = names.who(label)!; if (who.ids.length !== 1 || who.word || !isAbout(r, place, quote, label)) return 'WRONG_CHILD';
    const shown = forChild(text, label, at.flatMap(s => s.labels), names); return shown && /\p{L}[\p{L}\p{M}]/u.test(shown) ? { ...line, text: stop(shown), child: Number(who.ids[0]) } : 'WRONG_CHILD';
  }
  if (part === 'parent' && inText.length) return 'WRONG_CHILD';
  for (const x of inText) { if (!names.who(x)) return 'UNKNOWN_CHILD'; if (!at.some(s => s.labels.includes(x) || (s.guess && s.about === x))) return 'WRONG_CHILD'; if (!own && unknown(x) && part !== 'unsure') return 'UNKNOWN_CHILD'; }
  // One child in the line, several in its words: it must be the one these words are about.
  if (!own && part !== 'unsure' && inText.length === 1 && known(inText[0]) && !isAbout(r, place, quote, inText[0]) && said.named(quote).length !== 1) return 'WRONG_CHILD';
  return { ...line, text: stop(capital(names.show(text, x => names.name(x)))), child: null };
}
/** Null: this is no answer in the form that was asked for. */
export function checkAnswer(raw: unknown, r: Ready, own = false): (Checked & Pick<Feedback, 'withheld' | 'labels'>) | null {
  const a = raw as Record<string, unknown> | null; if (!a || typeof a !== 'object' || !PARTS.every(p => Array.isArray(a[p]))) return null;
  const out: Checked = { coach: [], parent: [], children: [], next: [], unsure: [], dropped: [] }, { names } = r, plain = (t: unknown) => (typeof t === 'string' ? names.show(t, x => names.name(x)) : '');
  for (const part of PARTS) for (const l of list(a[part])) { const line = checkLine(r, part, l, own); if (typeof line === 'string') out.dropped.push({ part, text: plain(l.text), quote: plain(l.quote), why: line }); else out[part].push(line); }
  const used = [...new Set([...r.said.sentences.filter(s => !s.safety && !s.order).flatMap(s => s.labels), ...names.labelsIn(JSON.stringify(r.about))])]; return { ...out, withheld: r.withheld, labels: used.map(label => ({ label, name: names.name(label) ?? '' })) };
}
