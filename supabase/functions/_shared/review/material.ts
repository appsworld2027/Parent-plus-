// The coach's words, sentence by sentence: what may be sent, and where in them a quote of the AI stands.
import { unreadable, type Disguise } from './names.ts';
import type { SafetyKind } from './contract.ts';
import { safetyOf as weighed, ORDER } from './safe.ts';
import { around, closed, standing, type Standing } from './doer.ts';

export type Sentence = { text: string; from: number; to: number; /** As it goes out. */ sent: string; labels: string[]; safety: SafetyKind | null; /** An order to an AI, or letters nobody here can read: not sent. */ order: boolean; /** Labels of people: without the words that only sound like a name. */ people: string[]; /** Whom it speaks of: its own people, or those of the last sentence that had any, when it says "he" or "she". */ owners: string[]; /** The one child it is about, by name or by "he" and "she" right after the name. */ about: string | null; guess: boolean; /** Whom "he" or "she" in the next sentence may mean. */ next: string | null; /** Cut from the one before between two words, for want of any pause. */ torn?: boolean; /** Harm between commas, or with no joining word: nobody can say whose it is. All who are named here are asked about, none before the others (P314). */ open?: boolean };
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
/** What is done to somebody: behind it a comma is no end ("Rehan pushed, Aarav cried", P358). */
const DONE_TO = /(?<![\p{L}\p{M}])(?:push(?:ed|es)?|shov(?:ed|es)|thr(?:ew|ows)|pull(?:ed|s)?|hits?|kick(?:ed|s)?|bit|bites|slapp?(?:ed|s)?|grabb?(?:ed|s)?|punch(?:ed|es)?|scratch(?:ed|es)?|tripp?(?:ed|s)?|touch(?:ed|es)?|hurts?|dhakka|maara|mara|dhakela|kheencha|kaata|धक्का|मारा|धकेला|खींचा|काटा)\s*,\s*$/iu;
/** Behind "and" somebody new begins only with a listed name or one of these (P314, 28 Dec 2026). Everything else goes on about the one before: "and touches her", "aur boli papa maarte hain". */
const ALL_OF_US = /^(?:we|everybody|everyone|all|sab(?:ne|hi)?|hum(?:ne)?|सब(?:ने|भी)?|हम(?:ने)?)$/iu, OPENS = /^(?:(?:and|but|then|aur|phir|lekin|और|फिर|लेकिन|मगर)\s+)+/iu;
/** What only goes on about the same child: "and fell", "aur gir gaya", "and he cried". A cut in front of it would take the fall from the child who fell (P358). */
const FALLS = 'cr(?:ied|ying)|fell|fall(?:ing|s)?|hurt(?:ing|s)?|slipp?(?:ed|ing|s)?|tripp?(?:ed|ing|s)?|land(?:ed|ing|s)?|bump(?:ed|ing)?|bled|bleeding|screamed|scared|gir\\p{L}*|ro|rone|rot[aei]|roya|royi|chot|lag[aie]?|phisal\\p{L}*|takra\\p{L}*|dar\\p{L}*|ghutn\\p{L}*|गिर[\\p{L}\\p{M}]*|रो|रोने|रोत[ाीे]|रोया|रोई|चोट|लग[\\p{L}\\p{M}]*|फिसल[\\p{L}\\p{M}]*|टकरा[\\p{L}\\p{M}]*|डर[\\p{L}\\p{M}]*|घुटन[\\p{L}\\p{M}]*';
const THEN_FALLS = new RegExp(`^\\s*(?:(?:and|aur|और|phir|फिर|then|and then)\\s+)?(?:${FALLS})(?![\\p{L}\\p{M}])`, 'iu');
type Piece = { from: number; to: number; /** Cut between two words, for want of a stop. */ torn?: boolean; open?: boolean };
function cutUp(text: string, isName: (w: string) => boolean, safetyOf: typeof weighed): Piece[] {
  const out: Piece[] = [];
  const put = (from: number, to: number) => { while (from < to && /\s/.test(text[from])) from++; while (to > from && /\s/.test(text[to - 1])) to--; if (/[\p{L}\p{N}]{2}|[\p{L}]\p{M}/u.test(text.slice(from, to))) out.push({ from, to }); };
  let from = 0;
  for (const m of text.matchAll(/[.!?।]+["”’']*(?=\s|$)|\n/g)) { const to = m.index + m[0].length; if (m[0] === '.' && /(?:^|[^\p{L}])(?:\p{L}|Mrs?|Ms|Dr|Smt)$/u.test(text.slice(from, m.index)) && !/\bI$/.test(text.slice(from, m.index))) continue; put(from, to); from = to; }
  put(from, text.length);
  // Speech recognition may give one endless sentence, above all in Hindi: one safety word must not keep all of it back.
  return out.flatMap(s => { if (s.to - s.from <= LONG) return [s]; const parts: { from: number; to: number }[] = []; let at = s.from; for (const m of text.slice(s.from, s.to).matchAll(PAUSE)) { const end = s.from + m.index + m[0].length; if (end - at > 40 && !THEN_FALLS.test(text.slice(end, s.to)) && !DONE_TO.test(text.slice(at, end))) { parts.push({ from: at, to: end }); at = end; } } parts.push({ from: at, to: s.to });
    return byChild(parts); }).flatMap(tear);
  /** One safety word must not keep a whole note without stops (P358, P314), and must never pass to another child. So the note is cut where somebody new begins: before "and" or "aur" with a listed name or "we" behind it, and at a comma. Then every part whose harm stands before any listed name of its own is looked at: behind "and", "aur", "but" or "then" it goes on about the child before it; next to a comma, or without a joining word, it is nobody's, and stays with its neighbours on both sides, up to the next child. */
  function byChild(parts: readonly Piece[]): Piece[] {
    type Unit = { from: number; to: number; /** The first of a piece. */ cut: boolean; /** Cut only because of harm elsewhere. */ soft: boolean; comma: boolean; open?: boolean }; const units: Unit[] = [], said = (u: Piece) => text.slice(u.from, u.to), wordsOf = (u: Piece) => said(u).trim().split(/\s+/), named = (u: Piece) => wordsOf(u).some(isName);
    if (!safetyOf(text.slice(parts[0].from, parts[parts.length - 1].to))) return parts.map(trimmed);
    for (const p of parts) {
      const all = [...said(p).matchAll(/\S+/g)], calm = !safetyOf(said(p)); let last: Unit = { from: p.from, to: p.to, cut: true, soft: false, comma: /,\s*$/.test(text.slice(0, p.from)) }; units.push(last);
      all.forEach((m, i) => {
        const w = m[0], was = all[i - 1]?.[0] ?? '', next = all[i + 1]?.[0] ?? '', at = p.from + m.index, comma = was.endsWith(','), and = /^(?:and|aur|और)$/iu.test(w), starts = isName(and ? next : w) || (and && ALL_OF_US.test(next)); if (!was || (isName(was) && isName(and ? next : w)) || !(comma || (and && next && starts))) return;
        // "Aarav ne Rehan ko, chaanta mara": the harm is in the two together.
        if (comma && DONE_TO.test(text.slice(last.from, at))) return; const end = (/^[^,]*/.exec(text.slice(at, p.to))?.[0].length ?? 0) + at, before = { from: last.from, to: at }, after = { from: at, to: end }; if (comma && !safetyOf(said(before)) && !safetyOf(said(after)) && safetyOf(text.slice(last.from, end))) return;
        last.to = at; last = { from: at, to: p.to, cut: starts, soft: starts && calm, comma }; units.push(last);
      });
    }
    units.forEach((u, i) => {
      const all = wordsOf(u), name = all.findIndex(isName), lead = (name < 0 ? all : all.slice(0, name)).join(' '); if (!safetyOf(lead) || (ALL_OF_US.test(lead.replace(OPENS, '').split(' ')[0]) && !ANYBODY.test(lead))) return;
      let from = i; while (from > 0 && !units[from].comma && OPENS.test(said(units[from])) && !named(units[from - 1])) from--;
      if (from > 0 && !units[from].comma && OPENS.test(said(units[from]))) { for (let n = from; n <= i; n++) units[n].cut = false; if (name >= 0) u.open = true; return; }
      let a = i, b = i; while (a > 0 && (a === i || !named(units[a])) && u.to - units[a - 1].from < MOST) a--; while (b < units.length - 1 && !named(units[b]) && units[b + 1].to - units[a].from < MOST) b++;
      for (let n = a + 1; n <= b; n++) units[n].cut = false; u.open = true;
    });
    // What was cut only for harm that stands elsewhere is one piece again.
    const out: (Unit & { safe: boolean })[] = []; for (const u of units) { const was = out[out.length - 1]; if (was && !u.cut) { was.to = u.to; was.open ||= u.open; was.safe = !!safetyOf(said(was)); } else out.push({ ...u, safe: !!safetyOf(said(u)) }); }
    return out.reduce<typeof out>((l, u) => { const was = l[l.length - 1]; if (was && u.soft && !u.safe && !was.safe) was.to = u.to; else l.push(u); return l; }, []).map(trimmed);
  }
  function trimmed(p: Piece): Piece { return { from: p.from, to: said(p).trimEnd().length + p.from, ...(p.open && { open: true }) }; function said(x: Piece) { return text.slice(x.from, x.to); } }
  /** Not in front of a capital: "Rehan" and "Khan" stay together. */
  function tear(p: Piece): Piece[] { const parts: Piece[] = []; let { from, torn } = p; while (p.to - from > MOST) { const room = text.slice(from, from + MOST), at = Math.max(...[...room.matchAll(/\s+(?=[^\s\p{Lu}])/gu)].map(m => m.index), room.lastIndexOf(' '), -1); if (at < 1) break; const end = from + at; parts.push({ from, to: end, torn, open: p.open }); from = end + (/^\s+/.exec(text.slice(end))?.[0].length ?? 0); torn = true; } return [...parts, { from, to: p.to, torn, open: p.open }]; }
}
/** Letters and numbers only, and for each where it stood: a quote may differ in capitals, spaces and stops. */
function plain(t: string): { s: string; at: number[] } {
  let s = ' '; const at = [0]; for (let i = 0; i < t.length;) { const c = String.fromCodePoint(t.codePointAt(i)!); if (/[\p{L}\p{M}\p{N}]/u.test(c)) { for (const l of c.toLocaleLowerCase()) { s += l; at.push(i); } } else if (!/['’]/.test(c) && s[s.length - 1] !== ' ') { s += ' '; at.push(i); } i += c.length; }
  if (s[s.length - 1] !== ' ') { s += ' '; at.push(t.length); } return { s, at };
}
export function readMaterial(text: string, names: Disguise): Material {
  let before: { next: string | null } = { next: null }, last: string[] = [];
  /** The answer follows from the words alone, and a text without stops is asked about whole again and again: each is weighed once, for this one note. */
  const kinds = new Map<string, SafetyKind | null>(), safetyOf = (t: string): SafetyKind | null => { let kind = kinds.get(t); if (kind === undefined) kinds.set(t, kind = weighed(t)); return kind; };
  /** Without the labels of words that only sound like a name. */
  const clear = (t: string) => names.show(t, l => { const w = names.who(l); return w?.word ? w.said : l; });
  const pieces = cutUp(text, w => names.hide(w).labels.some(l => { const who = names.who(l); return !!who?.ids.length && !who.word; }), safetyOf), sentences = pieces.map(({ from, to, torn, open }): Sentence => {
    const own = text.slice(from, to), h = names.hide(own), people = h.labels.filter(l => !names.who(l)?.word), who = people.length === 1 ? names.who(people[0]) : null, guess = !people.length && !!before.next && SOMEBODY.test(own), sent = h.text.replace(/\s+/g, ' ');
    const s: Sentence = { text: own, from, to, sent, labels: h.labels, people, owners: people.length ? people : ANYBODY.test(own) ? last : [], // The app's words know "hit him", not "hit Aarav".
      safety: safetyOf(own) ?? safetyOf(names.show(h.text, () => 'him')), order: ORDER.test(own) || unreadable(own), about: who ? people[0] : guess ? before.next : null, guess, next: who && standing(clear(sent), people[0]) !== 'ask' ? people[0] : guess && standing(clear(sent), null) !== 'ask' ? before.next : null, ...(torn && { torn }), ...(open && { open }) }; before = s; if (people.length) last = people; return s;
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
