// The coach's words, sentence by sentence: what may be sent, and where in them a quote of the AI stands.
import { unreadable, type Disguise } from './names.ts';
import type { SafetyKind } from './contract.ts';
import { safetyOf, ORDER } from './safe.ts';
import { around, closed, standing, type Standing } from './doer.ts';

export type Sentence = { text: string; from: number; to: number; /** As it goes out. */ sent: string; labels: string[]; safety: SafetyKind | null; /** An order to an AI, or letters nobody here can read: not sent. */ order: boolean; /** Labels of people: without the words that only sound like a name. */ people: string[]; /** Whom it speaks of: its own people, or those of the last sentence that had any, when it says "he" or "she". */ owners: string[]; /** The one child it is about, by name or by "he" and "she" right after the name. */ about: string | null; guess: boolean; /** Whom "he" or "she" in the next sentence may mean. */ next: string | null; /** Cut from the one before between two words, for want of any pause. */ torn?: boolean };
/** Where a quote stands: its sentences, and the whole parts of them that it touches, with labels. */
export type Place = { at: Sentence[]; scope: string };
export type Material = {
  /** The one rule for a child in a line (P314, 28 Dec 2026). Sure: certain by its name, the one who does it, and nobody else in these sentences, also not as "she". A guess: the only child of the class that fits. Everything else is asked. */ standing(place: Place, label: string): Standing;
  sentences: Sentence[]; /** The sentences that may be sent, one a line. */ sent: string; /** Where a quote stands; null when it is not in what was sent. `part`: only in these. */ find(quote: unknown, part?: readonly Sentence[]): Place | null; /** The people named inside the quote itself: a sentence without stops may hold more. */ named(quote: unknown): string[] };
const SOMEBODY = /^(?:(?:and|but|then|so|also|now|later|today|aur|phir|और|फिर|लेकिन)[\s,]+)*(?:he|she|his|her|him|usne|uska|uski|usko|use|woh|wo|vo|उसने|उसका|उसकी|उसको|उसे|वह|वो)(?![\p{L}\p{M}])/iu;
const ANYBODY = /(?<![\p{L}\p{M}])(?:he|she|his|her|him|they|them|their|usne|uska|uski|usko|use|isne|iska|iski|isko|inko|unko|unka|unki|unhe|unhen|woh|wo|vo|unhone|उसने|उसका|उसकी|उसको|उसे|इसने|इसका|इसकी|इसको|इसे|उनको|उनका|उनकी|उन्हें|वह|वो|उन्होंने)(?![\p{L}\p{M}])/iu;
const LONG = 240, /** The database takes 500 letters a line. */ MOST = 460;
/** Where the coach pauses in words without stops: at a comma, before "and then" or "but", and in Hindi behind the verb that ends a sentence. "Aur" alone may be "more" ("aur practice chahiye"), or stand between two names. */
const ENDS = 'है|हैं|था|थी|थे|चाहिए|hai|hain|tha|thi|chahiye', PAUSE = new RegExp(`,\\s+|\\s+(?=(?:and then|but|then|phir|lekin|फिर|लेकिन|मगर)\\s)|(?<=(?<![\\p{L}\\p{M}])(?:${ENDS}))\\s+(?!(?:${ENDS}|ki|कि|to|तो|na|ना|jab|जब|hai|है)(?![\\p{L}\\p{M}]))`, 'giu');
/** Behind "and" somebody new begins only with a listed name or one of these (P314, 28 Dec 2026). Everything else goes on about the one before: "and touches her", "aur boli papa maarte hain". */
const ALL_OF_US = /^(?:we|everybody|everyone|all|sab(?:ne|hi)?|hum(?:ne)?|सब(?:ने|भी)?|हम(?:ने)?)$/iu, OPENS = /^(?:(?:and|but|then|aur|phir|lekin|और|फिर|लेकिन|मगर)\s+)+/iu;
/** What only goes on about the same child: "and fell", "aur gir gaya", "and he cried". A cut in front of it would take the fall from the child who fell (P358). */
const FALLS = 'cr(?:ied|ying)|fell|fall(?:ing|s)?|hurt(?:ing|s)?|slipp?(?:ed|ing|s)?|tripp?(?:ed|ing|s)?|land(?:ed|ing|s)?|bump(?:ed|ing)?|bled|bleeding|screamed|scared|gir\\p{L}*|ro|rone|rot[aei]|roya|royi|chot|lag[aie]?|phisal\\p{L}*|takra\\p{L}*|dar\\p{L}*|ghutn\\p{L}*|गिर[\\p{L}\\p{M}]*|रो|रोने|रोत[ाीे]|रोया|रोई|चोट|लग[\\p{L}\\p{M}]*|फिसल[\\p{L}\\p{M}]*|टकरा[\\p{L}\\p{M}]*|डर[\\p{L}\\p{M}]*|घुटन[\\p{L}\\p{M}]*';
const THEN_FALLS = new RegExp(`^\\s*(?:(?:and|aur|और|phir|फिर|then|and then)\\s+)?(?:${FALLS})(?![\\p{L}\\p{M}])`, 'iu');
type Piece = { from: number; to: number; /** Cut between two words, for want of a stop. */ torn?: boolean };
function cutUp(text: string, isName: (w: string) => boolean): Piece[] {
  const out: Piece[] = [];
  const put = (from: number, to: number) => { while (from < to && /\s/.test(text[from])) from++; while (to > from && /\s/.test(text[to - 1])) to--; if (/[\p{L}\p{N}]{2}|[\p{L}]\p{M}/u.test(text.slice(from, to))) out.push({ from, to }); };
  let from = 0;
  for (const m of text.matchAll(/[.!?।]+["”’']*(?=\s|$)|\n/g)) { const to = m.index + m[0].length; if (m[0] === '.' && /(?:^|[^\p{L}])(?:\p{L}|Mrs?|Ms|Dr|Smt)$/u.test(text.slice(from, m.index)) && !/\bI$/.test(text.slice(from, m.index))) continue; put(from, to); from = to; }
  put(from, text.length);
  // Speech recognition may give one endless sentence, above all in Hindi: one safety word must not keep all of it back.
  return out.flatMap(s => { if (s.to - s.from <= LONG) return [s]; const parts: { from: number; to: number }[] = []; let at = s.from; for (const m of text.slice(s.from, s.to).matchAll(PAUSE)) { const end = s.from + m.index + m[0].length; if (end - at > 40 && !THEN_FALLS.test(text.slice(end, s.to))) { parts.push({ from: at, to: end }); at = end; } } parts.push({ from: at, to: s.to }); // One safety word must not keep a whole note without stops (P358, P314): only then it is cut at "and" and "aur" too, where somebody new begins, and at a comma before a listed name, never between two names. Without a joining word nobody can say where one child ends and the next begins: such a note stays whole (P314).
    const more = (p: Piece): Piece[] => {
      const said = text.slice(p.from, p.to); if (!safetyOf(said)) return [p]; const cut: Piece[] = [], all = [...said.matchAll(/\S+/g)]; let from = p.from;
      all.forEach((m, i) => {
        const w = m[0], was = all[i - 1]?.[0] ?? '', next = all[i + 1]?.[0] ?? '', at = p.from + m.index; if (!was || !next || at - from < 12) return;
        if (/^(?:and|aur|और)$/iu.test(w) ? !(isName(was) && isName(next)) && (isName(next) || ALL_OF_US.test(next)) : was.endsWith(',') && isName(w) && !isName(was)) { cut.push({ from, to: at }); from = at; }
      });
      return [...cut, { from, to: p.to }];
    };
    // A safety word stays with its child: what stands before the first listed name of a piece belongs to the one before it, also behind "then", "but" or a comma, and however short the piece (P314).
    const nobody = (p: Piece) => { const all = text.slice(p.from, p.to).trim().split(/\s+/), name = all.findIndex(isName), said = (name < 0 ? all : all.slice(0, name)).join(' '); return !!safetyOf(said) && (!ALL_OF_US.test(said.replace(OPENS, '').split(' ')[0]) || ANYBODY.test(said)); };
    const joined = (all: Piece[]) => all.reduce<Piece[]>((l, p) => { const was = l[l.length - 1]; if (was && nobody(p)) was.to = p.to; else l.push({ ...p }); return l; }, []);
    return joined(joined(parts.flatMap(more)).flatMap(more)).map(p => ({ from: p.from, to: text.slice(p.from, p.to).trimEnd().length + p.from })); }).flatMap(tear);
  /** Not in front of a capital: "Rehan" and "Khan" stay together. */
  function tear(p: Piece): Piece[] { const parts: Piece[] = []; let { from, torn } = p; while (p.to - from > MOST) { const room = text.slice(from, from + MOST), at = Math.max(...[...room.matchAll(/\s+(?=[^\s\p{Lu}])/gu)].map(m => m.index), room.lastIndexOf(' '), -1); if (at < 1) break; const end = from + at; parts.push({ from, to: end, torn }); from = end + (/^\s+/.exec(text.slice(end))?.[0].length ?? 0); torn = true; } return [...parts, { from, to: p.to, torn }]; }
}
/** Letters and numbers only, and for each where it stood: a quote may differ in capitals, spaces and stops. */
function plain(t: string): { s: string; at: number[] } {
  let s = ' '; const at = [0]; for (let i = 0; i < t.length;) { const c = String.fromCodePoint(t.codePointAt(i)!); if (/[\p{L}\p{M}\p{N}]/u.test(c)) { for (const l of c.toLocaleLowerCase()) { s += l; at.push(i); } } else if (!/['’]/.test(c) && s[s.length - 1] !== ' ') { s += ' '; at.push(i); } i += c.length; }
  if (s[s.length - 1] !== ' ') { s += ' '; at.push(t.length); } return { s, at };
}
export function readMaterial(text: string, names: Disguise): Material {
  let before: { next: string | null } = { next: null }, last: string[] = [];
  /** Without the labels of words that only sound like a name. */
  const clear = (t: string) => names.show(t, l => { const w = names.who(l); return w?.word ? w.said : l; });
  const pieces = cutUp(text, w => names.hide(w).labels.some(l => { const who = names.who(l); return !!who?.ids.length && !who.word; })), sentences = pieces.map(({ from, to, torn }): Sentence => {
    const own = text.slice(from, to), h = names.hide(own), people = h.labels.filter(l => !names.who(l)?.word), who = people.length === 1 ? names.who(people[0]) : null, guess = !people.length && !!before.next && SOMEBODY.test(own), sent = h.text.replace(/\s+/g, ' ');
    const s: Sentence = { text: own, from, to, sent, labels: h.labels, people, owners: people.length ? people : ANYBODY.test(own) ? last : [], // The app's words know "hit him", not "hit Aarav".
      safety: safetyOf(own) ?? safetyOf(names.show(h.text, () => 'him')), order: ORDER.test(own) || unreadable(own), about: who ? people[0] : guess ? before.next : null, guess, next: who && standing(clear(sent), people[0]) !== 'ask' ? people[0] : guess && standing(clear(sent), null) !== 'ask' ? before.next : null, ...(torn && { torn }) }; before = s; if (people.length) last = people; return s;
  });
  // "kicked" and "him" on the two sides of a cut without a stop: both stay with the coach.
  pieces.forEach((p, i) => { if (!p.torn || !i) return; const [a, b] = [sentences[i - 1], sentences[i]], seam = `${names.show(a.sent, () => 'him').slice(-90)} ${names.show(b.sent, () => 'him').slice(0, 90)}`, kind = safetyOf(seam); if (kind) { a.safety ??= kind; b.safety ??= kind; } });
  const open = sentences.filter(s => !s.safety && !s.order), sent = open.map(s => s.sent).join('\n');
  const looked = new Map<readonly Sentence[], { text: string; hay: ReturnType<typeof plain>; spans: { s: Sentence; from: number; to: number }[] }>();
  const book = (part: readonly Sentence[]) => { const had = looked.get(part); if (had) return had; let start = 0; const text = part.map(s => s.sent).join('\n'), made = { text, hay: plain(text), spans: part.map(s => { const at = { s, from: start, to: start + s.sent.length }; start += s.sent.length + 1; return at; }) }; looked.set(part, made); return made; };
  return { sentences, sent, standing({ at, scope: labels }, label) {
    const scope = clear(labels);
    const who = names.who(label); if (!who || !(who.sure || who.guess) || names.labelsIn(scope).some(l => l !== label && !names.who(l)?.ids.length)) return 'ask';
    const he = !at.some(s => s.people.includes(label)), does = he ? standing(scope, null) : standing(scope, scope.includes(label) ? label : null); if (does === 'ask') return 'ask';
    // "Child A was brave and Child B was shy": sure when the quote is that child's own part, or the one part of all of them.
    const line = at.length === 1 && at[0].people.every(p => names.who(p)?.sure) ? closed(clear(at[0].sent)) : null, part = line && closed(scope), whole = part?.get(label); if (who.sure && !he && whole && [...part!.values()].every(w => w === whole)) return 'sure';
    return who.sure && !he && scope.includes(label) && at.every(s => !s.guess && s.people.every(p => p === label) && standing(clear(s.sent), label) === 'sure') ? 'sure' : 'guess';
  }, named: quote => (typeof quote === 'string' ? names.labelsIn(quote).filter(l => !names.who(l)?.word) : []), find(quote, part = open) {
    if (typeof quote !== 'string') return null; const needle = plain(quote).s, { text: all, hay, spans } = book(part); if (needle.trim().length < 3) return null; const at = hay.s.indexOf(needle); if (at < 0) return null;
    const from = hay.at[at + 1], to = hay.at[at + needle.length - 2]; const hit = spans.filter(x => x.from <= to && from < x.to), found = hit.map(x => x.s);
    // Sentences side by side only: between two others may stand one that was kept back.
    const first = sentences.indexOf(found[0]); return hit.length && found.every((h, i) => sentences[first + i] === h) ? { at: found, scope: around(all.slice(hit[0].from, hit[hit.length - 1].to), from - hit[0].from, to + 1 - hit[0].from) } : null;
  } };
}
