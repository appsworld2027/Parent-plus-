// The summary of a class, nothing asked of the coach: the fixed rules always run here on the phone; an AI may word it better from picked passages with hidden names, and only what holds against the words is shown (docs/product/class-listener/ORDER.md, 3).
import { checkClassLines } from '../../supabase/functions/_shared/voice-lab/class-check.ts';
import { CLASS, CLASS_CUT, tokensOf } from '../../supabase/functions/_shared/voice-lab/class.ts';
import { labelOf } from '../../supabase/functions/_shared/review/names.ts';
import type { ClassInfo, ClassSummaryAnswer, ClassSummaryRequest, Gate, Important, Line, Sent, Summarise, Summary, Transcript } from '../core/types';
import { hiding, mayLeave, type Hidden, type Known, type Names } from './guard';
import { piecesOf, sourceOf, together, type Piece } from './pieces';
import { touchy } from './harm';
import { talk, without } from './ordinary';
import { aboutChild, aboutClass, activityIn, momentOf, onlyCalled, onlyManaged, OTHER_ONE, praises, skillsOf, surelyOne, troubles, WISH, type ClassPart } from './rules';
import { strangeWord, turned } from './says';
import { isKnown, plain, same } from './words';

type Fact = { kid: number; piece: Piece; good: boolean; weight: number; alone: boolean };
type Read = { facts: Fact[]; lines: Omit<Line, 'id'>[]; /** The piece a line of the rules stands on. */ from: Map<Omit<Line, 'id'>, Piece>; dropped: Summary['dropped']; heard: Set<number>; picked: { piece: Piece; kids: number[]; weight: number }[] };
/** Exactly these words: the scorer of the test classes reads them. */
const UNCLEAR = 'not understood', RUNS = 'Only talk that runs the class.', BREATH = 'Said in the same breath as something to look at, so it is no line and does not leave.';
const LINES = { child: 4, done: 10, worked: 8, hard: 8, next: 10 } as const, SAME_MOMENT = 20;
/** Words, sent and answered, that fit with the question and the form into 4,500 (CONTRACT.md, decision 8). */
const ROOM = 2_400, PASSAGES = 90;

/** Lets the screen breathe: an hour of words is a second or more of work on a phone. */
function breather() { let last = Date.now(); return async () => { if (Date.now() - last < 8) return; await new Promise<void>(done => { setTimeout(done, 0); }); last = Date.now(); }; }
/** What names two children, or stands beside a second one, never leaves as the words of one child or of nobody (decision 18). */
const may = (p: Piece) => p.kids.length < 2 && !p.mixed;
const key = (t: string) => (t.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(plain).join(' ');

async function read(info: ClassInfo, words: Transcript, names: Names, known: Known): Promise<Read> {
  const breathe = breather(), activity = activityIn(skillsOf(info)), kindOf = talk(without(activity)), out: Read = { facts: [], lines: [], from: new Map(), dropped: [], heard: new Set(), picked: [] }, seen = new Map<ClassPart, { said: string; what: string }[]>(), moments: { l: Omit<Line, 'id'>; tag: string; said: string; last: number }[] = [];
  const line = (p: Piece, part: Line['part'], child: number | null, important: Line['important'] = null): Omit<Line, 'id'> => { const { quote, from, to } = sourceOf(p); return { part, child: child === null ? null : names.children[child], important, text: quote, quote, utterances: [p.u.id], from, to, by: 'rules' }; };
  const all: Piece[][] = []; for (const u of words.utterances) { await breathe(); if (!u.words.length) continue; const own = piecesOf(u, names, known); if (all.length) together(all[all.length - 1], own); all.push(own); }
  /** One line only when the very same words were said again (decision 19): two falls told as one would hide a child. */
  const moment = (p: Piece, kid: number | null, important: Important, tag: string) => {
    const l = line(p, 'important', kid, important), said = key(l.quote), before = moments.find(x => x.tag === tag && x.l.child === l.child && x.said === said && l.from - x.last <= SAME_MOMENT);
    if (!before) moments.push({ l, tag, said, last: l.to }); else { before.last = l.to; if (!before.l.utterances.includes(p.u.id)) before.l.utterances.push(p.u.id); }
  };
  const list = (p: Piece, why: string) => { const { quote: text, from, to } = sourceOf(p); if (why === UNCLEAR || !out.dropped.some(d => d.text === text && d.why === why)) out.dropped.push({ text, why, from, to }); };
  for (const pieces of all) {
    await breathe(); if (!pieces.length) continue; const { u } = pieces[0];
    const each = pieces.map(p => { const m = momentOf(p), told = aboutChild(p), { verdict } = told; return { p, m, told, kind: onlyCalled(p) ? 'called' as const : kindOf(p, praises(p.s) || (verdict?.kind === 'child' && verdict.good)) }; });
    // Something to look at taints the whole stretch: whom the words beside it are about, nobody can say.
    const tainted = each.some(x => x.kind === 'look' || (x.m && x.m.important !== 'first-success'));
    for (const { p, m, told: { verdict, piece }, kind } of each) {
      if (m || (u.voice !== 'other' && !onlyCalled(p))) for (const t of p.tokens) if (t.kid !== null && !t.doubt) out.heard.add(t.kid);
      if (m) { for (const kid of m.kids.length ? m.kids : [null]) moment(p, kid, m.important, m.tag); if (m.important !== 'first-success') continue; }
      if (kind === 'look') moment(p, surelyOne(p) ? p.kids[0] : null, 'look', 'look');
      // A line about the class may stand beside any of the kinds; it leaves only when it is known as everyday talk.
      const part = aboutClass(p, activity), fit = kind === 'ordinary' && !tainted;
      if (part) {
        const l = line(p, part, p.kids.length === 1 ? p.kids[0] : null), had = seen.get(part) ?? [], said = key(l.quote), what = part === 'done' ? activity(p.s).sort().join() : said; seen.set(part, had);
        if (!had.some(x => x.said === said || x.what === what) && had.length < LINES[part]) { had.push({ said, what }); out.lines.push(l); out.from.set(l, p); } else if (kind === 'unclear') list(p, UNCLEAR);
        if (fit && may(p)) out.picked.push({ piece: p, kids: p.kids, weight: part === 'done' ? 2 : 4 }); continue;
      }
      if (kind === 'look' || kind === 'called') continue;
      if (verdict?.kind === 'no') { if (!m) list(piece, verdict.why); continue; }
      if (kind === 'unclear') { if (!m) list(p, UNCLEAR); continue; } if (kind === 'plain') { if (!m) list(p, RUNS); continue; }
      if (tainted) { list(p, BREATH); continue; }
      if (verdict) { const first = m?.important === 'first-success'; out.facts.push({ kid: piece.kids[0], piece, good: verdict.good || first, weight: verdict.weight + (first ? 3 : 0), alone: !touchy(piece.s) }); out.picked.push({ piece, kids: piece.kids, weight: verdict.weight }); }
      else if (m) { if (m.kids.length) out.facts.push({ kid: m.kids[0], piece: p, good: true, weight: 8, alone: true }); if (may(p)) out.picked.push({ piece: p, kids: p.kids, weight: 8 }); }
      else if (!p.kids.length && may(p) && u.voice !== 'other' && !p.question && !praises(p.s) && activity(p.s).length && !onlyManaged(p.s) && p.tokens.length > 3 && p.tokens.length < 40) out.picked.push({ piece: p, kids: [], weight: 1 });
    }
  }
  out.lines.push(...moments.map(m => m.l)); return out;
}

/** At most four lines a child, the same words once; then a parent draft where the child was praised at two moments. */
function childLines(facts: Fact[], names: Names): Omit<Line, 'id'>[] {
  const out: Omit<Line, 'id'>[] = [];
  names.children.forEach((child, kid) => {
    const said = new Set<string>(), mine = facts.filter(f => { const k = key(sourceOf(f.piece).quote); return f.kid === kid && !said.has(k) && !!said.add(k); }), best = [...mine].sort((a, b) => b.weight - a.weight), line = (f: Fact): Omit<Line, 'id'> => { const { quote, from, to } = sourceOf(f.piece); return { part: 'child', child, important: null, text: quote, quote, utterances: [f.piece.u.id], from, to, by: 'rules' }; };
    out.push(...mine.filter(f => best.slice(0, LINES.child).includes(f)).map(line)); const draft = evidence(facts, kid); if (!draft) return;
    const chosen = draft.map(line); out.push({ ...chosen[0], part: 'parent', text: `Today in class the coach said about ${child}: ${chosen.map(l => `“${l.quote}”`).join(', ')}.`, utterances: chosen.map(l => l.utterances[0]) });
  });
  return out;
}
/** What a parent draft may stand on: real praise of this child alone, from two moments (decision 20). No other child is in it. */
function evidence(facts: Fact[], kid: number): Fact[] | null {
  const mine = facts.filter(f => f.kid === kid && f.alone && f.good), said = new Set<string>(), each = mine.filter(f => { const k = key(sourceOf(f.piece).quote); return !said.has(k) && !!said.add(k); }), best = [...each].sort((a, b) => b.weight - a.weight).filter((f, i, all) => all.findIndex(x => x.piece.u.id === f.piece.u.id) === i).slice(0, 3);
  return best.length > 1 ? best.sort((a, b) => a.piece.u.from - b.piece.u.from) : null;
}

type Passage = { n: number; text: string; piece: Piece; hidden: Hidden };
/** The request, and which words each passage stands for. Null: nothing is fit to leave. */
function pick(info: ClassInfo, engine: ClassSummaryRequest['engine'], r: Read, names: Names, known: Known): { request: ClassSummaryRequest; passages: Passage[] } | null {
  // The plan, the skills and the name of the class have no neighbours that could tell a word from a name.
  const nameless = (t: string): string => { const h = mayLeave(t.trim(), names, w => known(w)); return h && h.sent === t.trim() ? h.sent : ''; }, seen = new Set<string>();
  const fit = r.picked.flatMap(x => { const { quote } = sourceOf(x.piece), hidden = mayLeave(quote, names, known), k = hidden && key(hidden.sent); if (!hidden || !k || hidden.sent.length > CLASS.passageLetters || seen.has(k) || touchy(x.piece.s) || momentOf(x.piece)?.important === 'safety') return []; seen.add(k); return [{ ...x, hidden }]; }).sort((a, b) => b.weight - a.weight);
  // In turns: the best of each child and of the class, then the second best, so that a quiet child has a place beside a loud one.
  const rows = new Map<number, typeof fit>(); for (const f of fit) for (const k of f.kids.length ? f.kids : [-1]) rows.set(k, [...(rows.get(k) ?? []), f]);
  const taken = new Set<(typeof fit)[number]>(); let room = ROOM;
  for (let i = 0, more = true; more && taken.size < PASSAGES; i++) { more = false; for (const row of rows.values()) { const f = row[i]; if (!f) continue; more = true; const size = tokensOf(JSON.stringify({ n: 99, text: f.hidden.sent })) + 1; if (taken.has(f) || size > room || taken.size >= PASSAGES) continue; taken.add(f); room -= size; } }
  const passages = [...taken].sort((a, b) => a.piece.u.from - b.piece.u.from || a.piece.tokens[0].at - b.piece.tokens[0].at).map((f, i): Passage => ({ n: i + 1, text: f.hidden.sent, piece: f.piece, hidden: f.hidden })); if (!passages.length) return null;
  const children = names.children.map((_, i) => labelOf(i)).filter(l => passages.some(p => new RegExp(`${l}(?![A-Za-z])`).test(p.text)));
  return { passages, request: { engine, language: info.language, subject: nameless(info.name), plan: info.plan.split(/[,;\n]+/).map(nameless).filter(Boolean).join(', ').slice(0, 300), skills: info.skills.map(nameless).filter(Boolean).slice(0, 20), children, passages: passages.map(({ n, text }) => ({ n, text })), instruction: null } };
}

const LABEL = /Child [A-Z]{1,2}(?![A-Za-z])/g;
const MAY_WRITE: readonly string[] = ['done', 'worked', 'hard', 'child', 'next', 'parent'];
type Raw = Extract<ClassSummaryAnswer, { ok: true }>['lines'][number];
/** A line of the AI with the names back and the words it stands on, or why it is not shown. The shared check has run before. */
function believe(l: Raw, passages: Passage[], r: Read, names: Names, show: (t: string) => string): Omit<Line, 'id'> | string {
  if (!MAY_WRITE.includes(l.part)) return 'An AI may not write this part.';
  const p = passages.find(x => x.n === l.n); if (!p) return 'It names a passage that was never sent.'; const kid = l.child === null ? null : names.children.findIndex((_, i) => labelOf(i) === l.child); if (kid === -1 || (kid !== null && !p.piece.kids.includes(kid))) return 'It is about a child who is not named in these words.';
  const others = (l.text.match(LABEL) ?? []).filter(x => x !== l.child); if (others.length) return 'It speaks of another child as well.'; if ((l.part === 'child' || l.part === 'parent') && kid === null) return 'It does not say which child it is about.';
  if (kid !== null && l.part !== 'child' && l.part !== 'parent' && l.part !== 'next') return 'One child does not belong in a line about the class.';
  const fact = r.facts.find(f => f.kid === kid && sourceOf(f.piece).quote === sourceOf(p.piece).quote); if ((l.part === 'child' || l.part === 'parent') && !fact) return 'The words do not say this about the child.';
  if (l.part === 'parent' && (!fact!.alone || !evidence(r.facts, kid!))) return 'Too little was said about this child for a message to the parents.';
  // A capital inside the sentence that nobody said is a name the AI made up.
  const said = new Set(key(p.text).split(' ')), strange = [...l.text.replace(LABEL, 'she').matchAll(/(?<=[\p{L}\p{M},;:] +)\p{Lu}[\p{L}\p{M}]+/gu)].find(m => !said.has(plain(m[0])) && !isKnown(m[0])); if (strange) return 'It holds a name that nobody said.';
  const { s } = p.piece, spoken = [...p.piece.tokens.map(t => t.c), ...(p.text.replace(LABEL, ' ').match(/[\p{L}\p{M}\p{N}'’]+/gu) ?? []).map(same)];
  if (l.part !== 'next' && WISH.test(s)) return 'This was only wished, or said with an “if”.'; if (turned(l.text.replace(LABEL, ' '), spoken, l.part)) return 'The words say that it was not so.';
  if (strangeWord(l.text.replace(LABEL, ' '), spoken, l.part, praises(s) || (fact?.good ?? false), troubles(s)) !== null) return 'It says more than was said.';
  const at = l.quote ? p.text.indexOf(l.quote) : -1; if (at < 0) return 'These words were not said.';
  const [from, to] = p.hidden.back(at, at + l.quote.length), { first, last } = sourceOf(p.piece), list = p.piece.u.words.slice(first, last + 1); let pos = 0; const hit = list.filter(w => { const a = pos, b = pos + w.text.length; pos = b + 1; return a < to && from < b; }); if (!hit.length) return 'These words were not said.';
  const said_ = hit.map(w => w.text).join(' ');
  return { part: l.part, child: kid === null ? null : names.children[kid], important: null, text: kid === null ? show(l.text) : said_, quote: said_, utterances: [p.piece.u.id], from: hit[0].from, to: hit[hit.length - 1].to, by: 'ai' };
}

const RULES = 'The fixed rules on this phone wrote this summary.';
const WHY: Record<string, string> = { LIMIT: 'Today’s free requests for this AI are used up.', FULL: 'The AI service is full just now.', SLOW: 'The AI took too long.', OFFLINE: 'There was no connection to the AI.', NEEDS_KEY: 'This AI is not set up yet.', SIGN_IN: 'You are not signed in, so the AI could not be asked.', NOT_ADMIN: 'This account may not ask the AI.', BAD_ANSWER: 'The answer of the AI could not be used.', INVALID: 'The AI did not take the request.', NOTHING_TO_SEND: 'Nothing in this class was fit to send to an AI.' };
const bytes = (t: string): number => { let n = 0; for (const c of t) { const p = c.codePointAt(0)!; n += p < 0x80 ? 1 : p < 0x800 ? 2 : p < 0x10000 ? 3 : 4; } return n; };
const isForm = (a: unknown): a is ClassSummaryAnswer => !!a && typeof a === 'object' && typeof (a as { ok?: unknown }).ok === 'boolean';
const ORDER: Line['part'][] = ['done', 'worked', 'hard', 'child', 'important', 'next', 'parent'];

export const summarise: Summarise = async (info, words, ai, gate: Gate): Promise<Summary> => {
  const start = Date.now(), { names, known } = hiding(info), r = await read(info, words, names, known), rules = [...r.lines, ...childLines(r.facts, names)], dropped = [...r.dropped], sent: Sent[] = [], stays = new Set<Omit<Line, 'id'>>(); let note: string | null = null, cut = false, own: Omit<Line, 'id'>[] = [];
  const show = (t: string) => t.replace(LABEL, l => names.children.find((_, i) => labelOf(i) === l) ?? 'a child');
  if (ai === 'phone-ai') note = `The phone’s own AI is not built in yet. ${RULES}`;
  else if (ai !== 'rules') {
    const asked = pick(info, ai, r, names, known);
    if (!asked) note = `${WHY.NOTHING_TO_SEND} ${RULES}`;
    else {
      const { request, passages } = asked, left = new Set(passages.map(p => p.piece)); for (const [l, p] of r.from) if (!left.has(p)) stays.add(l); const body = JSON.stringify(request), at = Date.now(); let answer: ClassSummaryAnswer | null = null; try { const a: unknown = await gate.words(request); if (isForm(a)) answer = a; } catch { /* What went wrong may hold words of the class, so it is not repeated. */ }
      sent.push({ ai, body: (answer && typeof answer.sent === 'string' && answer.sent) || body, bytesOut: bytes(body), bytesIn: answer ? bytes(JSON.stringify(answer)) : 0, ms: Date.now() - at });
      if (!answer) note = `The AI could not be asked. ${RULES}`; else if (!answer.ok) note = `${WHY[answer.code] ?? 'The AI could not be used.'} ${RULES}`;
      else {
        const checked = checkClassLines(answer.lines, request.passages, { children: request.children, skills: request.skills, plan: request.plan });
        for (const d of [...(Array.isArray(answer.dropped) ? answer.dropped : []), ...(checked?.dropped ?? [])]) if (d && d.why === CLASS_CUT) { cut = true; note = 'The answer of the AI was cut off. Its complete lines are here, and the fixed rules on this phone filled in the rest.'; } else if (d && typeof d.text === 'string' && typeof d.why === 'string') dropped.push({ text: show(d.text), why: d.why });
        for (const l of checked?.lines ?? []) { const line = believe(l, passages, r, names, show); if (typeof line === 'string') dropped.push({ text: show(l.text), why: line }); else if (!own.some(x => x.part === line.part && x.child === line.child && (x.text === line.text || x.part === 'parent')) && own.filter(x => x.part === line.part && x.child === line.child).length < (line.part === 'parent' ? 1 : LINES[line.part as keyof typeof LINES])) own.push(line); }
        if (!own.length) note = `${checked ? 'No line of the AI held against the words that were said.' : WHY.BAD_ANSWER} ${RULES}`;
      }
    }
  }
  // Lines of the AI take the place of the rules for the same child or the same part; what it left out, the rules fill in. Moments are always the rules'.
  // After a cut nobody knows what it would have written, so only the moments it did write about are taken.
  const mine = (l: Omit<Line, 'id'>) => own.filter(x => x.child === l.child && (x.part === l.part || (cut && l.part !== 'parent' && x.part !== 'parent'))), covers = (x: Omit<Line, 'id'>, l: Omit<Line, 'id'>) => !cut || l.part === 'parent' || (x.from < l.to && l.from < x.to);
  // What was never sent the AI could not write about, so its line of the rules always stays.
  const filled = rules.filter(l => l.part === 'important' || stays.has(l) || !mine(l).some(x => covers(x, l))), room = (l: Omit<Line, 'id'>, i: number) => l.part === 'important' || l.part === 'parent' || stays.has(l) || filled.slice(0, i).filter(x => x.part === l.part && x.child === l.child).length + own.filter(x => x.part === l.part && x.child === l.child).length < LINES[l.part];
  const lines = [...own, ...filled.filter(room)].sort((a, b) => ORDER.indexOf(a.part) - ORDER.indexOf(b.part) || a.from - b.from).map((l, i): Line => ({ id: `l${i + 1}`, ...l }));
  return { classId: words.classId, engine: words.engine, ai, lines, nothingHeard: info.children.filter((_, i) => !r.heard.has(i)), dropped, sent, ms: Date.now() - start, note };
};
