// The summary of a class, nothing asked of the coach: the fixed rules always run here on the phone; an AI may word it better from picked passages with hidden names, and only what holds against the words is shown (docs/product/class-listener/ORDER.md, 3). While the switch stands on off no AI is asked at all, and nothing leaves (CONTRACT.md, decision 19).
import { checkClassLines } from '../../supabase/functions/_shared/voice-lab/class-check.ts';
import { CLASS, CLASS_CUT, tokensOf } from '../../supabase/functions/_shared/voice-lab/class.ts';
import { labelOf } from '../../supabase/functions/_shared/review/names.ts';
import type { ClassInfo, ClassSummaryAnswer, ClassSummaryRequest, Gate, Important, Line, Sent, Summarise, Summary, Transcript, Utterance } from '../core/types';
import { hiding, mayLeave, type Hidden, type Known, type Names } from './guard';
import { ordersOf, takesBack, type Orders } from './order';
import { eventsOf, heldBack, ranked, type Event, type Heard } from './events';
import { chosen, corrects, falls, ofClass, piecesIn, planned, refusedSoon, saidAbout, wholeOf, type OfClass } from './said';
import { AT_ONCE, piecesOf, sourceOf, together, type Piece, type Stretch } from './pieces';
import { touchy } from './harm';
import { aboutChild, activityIn, FIRST_TIME, instructs, momentOf, onlyCalled, onlyRuns, OTHER_ONE, praises, skillsOf, surelyOne, troubles, WISH, type Moment, type Said } from './rules';
import { strangeWord, turned } from './says';
import { worry } from './sign';
import { AI_OFF, DRAFTS_OFF } from './switch';
import { isKnown, plain, same } from './words';

type Own = Omit<Line, 'id'>;
type Fact = { kid: number; piece: Piece; good: boolean; /** It and all that was said with it is praise of this child. */ praise: boolean; weight: number };
type Read = { /** Every piece of the class, in order. */ pieces: Piece[]; /** Stretches without one word in them. */ wordless: Utterance[]; facts: Fact[]; lines: Own[]; /** The pieces a line stands on: what stands under no line that is shown is listed as not understood. */ stands: Map<Own, Piece[]>; heard: Set<number>; perhaps: Map<Piece, number>; picked: { piece: Piece; kids: number[]; weight: number; /** Closed praise or a line of the class. */ sure: boolean; /** A success the coach took back: it is never sent. */ gone: boolean }[]; /** Every piece with what the rules found in it: what belongs to an event never leaves. */ marks: Heard[]; /** Moments behind the limit, and what the rules found only as a word of the sport, a song or a story: counted, never silent (decision 23c). */ more: { text: string; from: number; to: number; pieces: Piece[] }[] };
/** Exactly these words: the scorer of the test classes reads them. */
const UNCLEAR = 'not understood';
export const MORE = 'more to look at';
/** A listed child whose name is a word too was perhaps named here; the name follows (decision 23a). */
export const PERHAPS = 'perhaps heard: ';
const LINES = { child: 4, done: 10, worked: 8, hard: 8, next: 10 } as const, SAME_MOMENT = 20;
/** Words, sent and answered, that fit with the question and the form into 4,500 (CONTRACT.md, decision 8). */
const ROOM = 2_400, PASSAGES = 90;

/** Lets the screen breathe: an hour of words is a second or more of work on a phone. */
function breather() { let last = Date.now(); return async () => { if (Date.now() - last < 8) return; await new Promise<void>(done => { setTimeout(done, 0); }); last = Date.now(); }; }
/** What names two children, or stands beside a second one, never leaves as the words of one child or of nobody (decision 18). */
const may = (p: Piece) => p.kids.length < 2 && !p.mixed;
const key = (t: string) => (t.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(plain).join(' '), said = (p: Piece) => key(sourceOf(p).quote);
const lineOf = (p: Piece, part: Line['part'], child: string | null, important: Line['important'] = null): Own => { const { quote, from, to } = sourceOf(p); return { part, child, important, text: quote, quote, utterances: [p.u.id], from, to, by: 'rules' }; };

/** What the rules found in it. A sign that something may be wrong wins over a "first time": judged for worry as if it were not praised, it is no first success, and stands on top (decision 27e). "By himself" and "at last" without those words stand as before. */
function found(p: Piece): { m: Moment | null; wrong: boolean } { const m = momentOf(p), wrong = m?.important === 'first-success' && FIRST_TIME.test(p.s) && worry(p, false, instructs(p.s)); return { m: wrong ? null : m, wrong }; }
/** Whatever follows less than 1.5 seconds behind praise may take it back: a refusal, another name, a sign that something is wrong (decision 22). Later, anywhere in the window, only a refusal or another name does (decision 26a). */
function takeBack(all: Stretch[], orders: Orders): void {
  for (const [i, a] of all.entries()) {
    const kid = a.tokens.find(t => t.kid !== null)?.kid; if (kid === undefined) continue;
    for (let n = i + 1; n < all.length && all[n].from - a.to < AT_ONCE && !a.taken; n++) { const b = all[n], other = b.tokens.some(t => (t.kid !== null && t.kid !== kid) || (t.near !== null && t.near !== kid)); a.taken = takesBack(b.s, other, orders) || b.pieces.some(p => { const { m, wrong } = found(p); return wrong || (m ? m.important !== 'first-success' : !orders.instructs(b.s) && worry(p, false, instructs(p.s))); }); }
    a.taken ||= falls(all, i, orders);
  }
}
type Each = { p: Piece; m: Moment | null; about: Said | null; runs: boolean; look: boolean };
const quotesOf = (pieces: Piece[]): string => { const had = new Set<string>(); return pieces.flatMap(p => { const k = said(p); if (had.has(k)) return []; had.add(k); return [sourceOf(p).quote]; }).join(' … '); };
/** The very same words once more within twenty seconds are the same moment (decision 19). */
function again20(events: Event[]): Event[] {
  const out: Event[] = []; for (const e of events) { const words = quotesOf(e.pieces), before = out.find(x => x.kid === e.kid && x.important === e.important && quotesOf(x.pieces) === words && sourceOf(e.pieces[0]).from - sourceOf(x.pieces[x.pieces.length - 1]).to <= SAME_MOMENT); if (before) { before.pieces.push(...e.pieces); before.told.push(...e.told); } else out.push(e); }
  return out;
}
async function read(info: ClassInfo, words: Transcript, names: Names, known: Known): Promise<Read> {
  const breathe = breather(), skills = skillsOf(info), activity = activityIn(skills), orders = ordersOf(skills), out: Read = { pieces: [], wordless: [], facts: [], lines: [], stands: new Map(), heard: new Set(), perhaps: new Map(), picked: [], marks: [], more: [] }, moments: { l: Own; tag: string; said: string; last: number }[] = [];
  const all: Piece[][] = []; for (const u of words.utterances) { await breathe(); if (!u.words.length) continue; const own = piecesOf(u, names, known); if (!own.length) { out.wordless.push(u); continue; } if (all.length) together(all[all.length - 1], own); all.push(own); out.pieces.push(...own); }
  const wholes = [...new Set(out.pieces.map(p => p.whole))], place = new Map(wholes.map((w, i) => [w, i])), classes: OfClass[] = []; takeBack(wholes, orders);
  /** Something in the window takes a success back, or a line of the class (decisions 23c and 26a). */
  const refused = (p: Piece): boolean => refusedSoon(wholes, place.get(p.whole)!), gone = (p: Piece): boolean => refused(p) || falls(wholes, place.get(p.whole)!, orders);
  /** The same words once more: the line that stands already has one more source. */
  const again = (l: Own, p: Piece) => { if (!l.utterances.includes(p.u.id)) l.utterances.push(p.u.id); out.stands.get(l)!.push(p); };
  const add = (l: Own, p: Piece) => { out.lines.push(l); out.stands.set(l, [p]); };
  /** A first success has a line of its own; the very same words said again are one (decision 19). */
  const moment = (p: Piece, kid: number | null, tag: string) => {
    const l = lineOf(p, 'important', kid === null ? null : names.children[kid], 'first-success'), before = moments.find(x => x.tag === tag && x.l.child === l.child && x.said === said(p) && l.from - x.last <= SAME_MOMENT);
    if (before) { before.last = l.to; again(before.l, p); } else { moments.push({ l, tag, said: said(p), last: l.to }); add(l, p); }
  };
  const looked: Each[][] = [], { marks } = out;
  for (const pieces of all) {
    await breathe(); const each = pieces.map((p): Each => { const { m, wrong } = found(p), about = aboutChild(p, orders), runs = onlyRuns(p); return { p, m, about, runs, look: wrong || (!runs && (!m || m.important === 'first-success') && worry(p, !!m || praises(p.s) || !!about?.good, instructs(p.s))) }; });
    looked.push(each); marks.push(...each.map(({ p, m, look }) => { const alarm = m && m.important !== 'first-success' ? m : null; return { p, m: alarm, look, kids: alarm ? alarm.kids : look && surelyOne(p) ? p.kids : [] }; }));
  }
  const events = again20(await eventsOf(marks, breathe)), { shown, more } = ranked(events, words.to - words.from), told = new Set(events.flatMap(e => e.told));
  for (const e of shown) { const l = { ...lineOf(e.main, 'important', e.kid === null ? null : names.children[e.kid], e.important), text: quotesOf(e.pieces), utterances: [...new Set(e.pieces.map(p => p.u.id))] }; add(l, e.main); out.stands.set(l, e.pieces); }
  for (const e of more) out.more.push({ text: quotesOf(e.pieces), from: sourceOf(e.pieces[0]).from, to: sourceOf(e.pieces[e.pieces.length - 1]).to, pieces: e.pieces });
  const placed = new Set(events.flatMap(e => e.pieces)); for (const { p, m, look } of marks) if ((m || look) && !placed.has(p)) { const { quote: text, from, to } = sourceOf(p); out.more.push({ text, from, to, pieces: [p] }); }
  for (const each of looked) {
    await breathe(); const { u } = each[0].p;
    // Something to look at taints the whole stretch: whom the words beside it are about, nobody can say.
    const tainted = each.some(x => x.look || (x.m && x.m.important !== 'first-success'));
    const alarmed = each.some(x => x.m && x.m.important !== 'first-success');
    for (const { p, m } of each) {
      if (m || !onlyCalled(p)) for (const t of p.tokens) { const kid = t.doubt ? null : t.kid ?? t.near; if (kid !== null) out.heard.add(kid); }
      if (!onlyCalled(p) && p.tokens.length > 1) for (const t of p.tokens) if (t.perhaps != null) out.perhaps.set(p, t.perhaps);
      if (m?.important !== 'first-success' || gone(p)) continue; const sure = !p.whole.taken && orders.first(p.s); for (const kid of m.kids.length && sure ? m.kids : [null]) moment(p, kid, m.tag);
    }
    const others = new Set(each.flatMap(x => x.p.kids)).size;
    for (const w of new Set(each.map(x => x.p.whole))) {
      const own = each.filter(x => x.p.whole === w), i = place.get(w)!, p = wholeOf(w); if (alarmed || own.some(x => told.has(x.p)) || own.every(x => x.runs) || (tainted && !corrects(p))) continue;
      // The AI, once asked, may see every stretch but those of an event; events, names and unknown words are judged where it is packed (decision 23e).
      const ours = ofClass(p, activity, w.from / (words.to || 1)), first = own.some(x => x.m?.important === 'first-success'), weight = ours?.part === 'next' || (first && w.taken) ? null : saidAbout(p, { all: wholes, i, others }, orders), cls = weight === null ? ours : null;
      const back = first && gone(p); if (may(p) && !tainted) out.picked.push({ piece: p, kids: p.kids, weight: weight ?? (cls ? 2 + cls.weight : 0), sure: !!cls || (orders.praises(p.s) && !w.taken), gone: back }); if (back) continue;
      if (weight !== null) { const good = orders.praises(p.s) && !w.taken && each.every(x => x.runs || orders.praises(wholeOf(x.p.whole).s)); out.facts.push({ kid: p.kids[0], piece: p, good, praise: good, weight: weight + (first ? 3 : 0) }); }
      else if (cls && !(cls.part === 'done' && refused(p))) classes.push(cls);
    }
  }
  // The same words again are one line with one more source; then the best proof of each activity, from the whole class (decision 23d).
  const once = new Map<string, { x: OfClass; more: Piece[] }>(); for (const x of classes) { const k = `${x.part} ${said(x.p)}`, had = once.get(k); if (had) had.more.push(x.p); else once.set(k, { x, more: [] }); }
  const same = new Map([...once.values()].map(o => [o.x, o.more])); for (const x of chosen([...same.keys()], LINES)) { const l = lineOf(x.p, x.part, surelyOne(x.p) ? names.children[x.p.kids[0]] : null); add(l, x.p); for (const p of same.get(x)!) again(l, p); }
  childLines(out, names); return out;
}

/** At most four lines a child, the same words once; then a parent draft where the child was praised at two moments. */
function childLines(out: Read, names: Names): void {
  names.children.forEach((child, kid) => {
    const mine: { f: Fact; pieces: Piece[]; said: string }[] = []; for (const f of out.facts) { if (f.kid !== kid) continue; const k = said(f.piece), before = mine.find(x => x.said === k); if (before) before.pieces.push(f.piece); else mine.push({ f, pieces: [f.piece], said: k }); }
    const best = [...mine].sort((a, b) => b.f.weight - a.f.weight).slice(0, LINES.child);
    for (const x of mine) if (best.includes(x)) { const l = lineOf(x.f.piece, 'child', child); l.utterances = [...new Set(x.pieces.map(p => p.u.id))]; out.lines.push(l); out.stands.set(l, x.pieces); }
    const draft = DRAFTS_OFF === null ? evidence(out.facts, kid) : null; if (!draft) return; const l = lineOf(draft[0].piece, 'parent', child);
    l.text = `Today in class the coach said about ${child}: ${draft.map(f => `“${sourceOf(f.piece).quote}”`).join(', ')}.`; l.utterances = draft.map(f => f.piece.u.id); out.lines.push(l); out.stands.set(l, draft.map(f => f.piece));
  });
}
/** What a parent draft may stand on: words that match the closed pattern of praise for this child alone, from two moments (decisions 19c and 20). */
function evidence(facts: Fact[], kid: number): Fact[] | null {
  const each = facts.filter(f => f.kid === kid && f.praise).filter((f, i, all) => all.findIndex(x => said(x.piece) === said(f.piece)) === i), best = each.sort((a, b) => b.weight - a.weight).filter((f, i, all) => all.findIndex(x => x.piece.u.id === f.piece.u.id) === i).slice(0, 3);
  return best.length > 1 ? best.sort((a, b) => a.piece.u.from - b.piece.u.from) : null;
}

type Passage = { n: number; text: string; piece: Piece; hidden: Hidden };
/** The request, and which words each passage stands for. Null: nothing is fit to leave. */
function pick(info: ClassInfo, engine: ClassSummaryRequest['engine'], r: Read, names: Names, known: Known, { held, beside }: Awaited<ReturnType<typeof heldBack>>): { request: ClassSummaryRequest; passages: Passage[] } | null {
  // The plan, the skills and the name of the class have no neighbours that could tell a word from a name.
  const nameless = (t: string): string => { const h = mayLeave(t.trim(), names, w => known(w)); return h && h.sent === t.trim() ? h.sent : ''; }, seen = new Set<string>();
  // What belongs to an event stays here (decision 23e), and so do the very same words said elsewhere: nobody could tell them apart. Right beside an event only closed praise and a line of the class leave: other words may be the same moment in plain words.
  const stay = (x: Read['picked'][number]) => held.has(x.piece.u) || (beside.has(x.piece.u) && !x.sure), kept = new Set([...r.pieces.filter(p => held.has(p.u)).map(p => wholeOf(p.whole)), ...r.picked.filter(stay).map(x => x.piece)].map(said));
  const fit = r.picked.flatMap(x => { if (x.gone) return []; const { quote } = sourceOf(x.piece), hidden = mayLeave(quote, names, known), k = hidden && key(hidden.sent); if (!hidden || !k || hidden.sent.length > CLASS.passageLetters || seen.has(k) || stay(x) || kept.has(said(x.piece)) || touchy(x.piece.s) || momentOf(x.piece)?.important === 'safety') return []; seen.add(k); return [{ ...x, hidden }]; }).sort((a, b) => b.weight - a.weight);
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
function believe(l: Raw, passages: Passage[], r: Read, names: Names, show: (t: string) => string): Own | string {
  if (!MAY_WRITE.includes(l.part)) return 'An AI may not write this part.';
  if (l.part === 'parent' && DRAFTS_OFF !== null) return DRAFTS_OFF;
  const p = passages.find(x => x.n === l.n); if (!p) return 'It names a passage that was never sent.'; const kid = l.child === null ? null : names.children.findIndex((_, i) => labelOf(i) === l.child); if (kid === -1 || (kid !== null && !p.piece.kids.includes(kid))) return 'It is about a child who is not named in these words.';
  const fact = r.facts.find(f => f.kid === kid && f.piece === p.piece); if (!fact && p.piece.whole.taken) return 'The coach took it back, or may have meant another child.';
  const others = (l.text.match(LABEL) ?? []).filter(x => x !== l.child); if (others.length) return 'It speaks of another child as well.'; if ((l.part === 'child' || l.part === 'parent') && kid === null) return 'It does not say which child it is about.';
  if (kid !== null && l.part !== 'child' && l.part !== 'parent' && l.part !== 'next') return 'One child does not belong in a line about the class.';
  if ((l.part === 'child' || l.part === 'parent') && !fact) return 'The words do not say this about the child.';
  if (l.part === 'parent' && (!fact!.praise || !evidence(r.facts, kid!))) return 'Too little was said about this child for a message to the parents.';
  // A capital inside the sentence that nobody said is a name the AI made up.
  const spokenHere = new Set(key(p.text).split(' ')), strange = [...l.text.replace(LABEL, 'she').matchAll(/(?<=[\p{L}\p{M},;:] +)\p{Lu}[\p{L}\p{M}]+/gu)].find(m => !spokenHere.has(plain(m[0])) && !isKnown(m[0])); if (strange) return 'It holds a name that nobody said.';
  const { s } = p.piece, spoken = [...p.piece.tokens.map(t => t.c), ...(p.text.replace(LABEL, ' ').match(/[\p{L}\p{M}\p{N}'’]+/gu) ?? []).map(same)];
  if (l.part === 'done' && planned(s)) return 'This was only planned.'; if (l.part !== 'next' && WISH.test(s)) return 'This was only wished, or said with an “if”.'; if (turned(l.text.replace(LABEL, ' '), spoken, l.part)) return 'The words say that it was not so.';
  if (strangeWord(l.text.replace(LABEL, ' '), spoken, l.part, praises(s) || (fact?.good ?? false), troubles(s)) !== null) return 'It says more than was said.';
  const at = l.quote ? p.text.indexOf(l.quote) : -1; if (at < 0) return 'These words were not said.';
  const [from, to] = p.hidden.back(at, at + l.quote.length), { first, last } = sourceOf(p.piece), list = p.piece.u.words.slice(first, last + 1); let pos = 0; const hit = list.filter(w => { const a = pos, b = pos + w.text.length; pos = b + 1; return a < to && from < b; }); if (!hit.length) return 'These words were not said.';
  // Praise cut out of a longer stretch hides what else was said to the child (decision 22).
  if (kid !== null && !fact?.good && praises(s) && hit.length < list.length) return 'It leaves out a part of what was said.';
  const said_ = hit.map(w => w.text).join(' ');
  return { part: l.part, child: kid === null ? null : names.children[kid], important: null, text: said_, quote: said_, utterances: [p.piece.u.id], from: hit[0].from, to: hit[hit.length - 1].to, by: 'ai' };
}

const RULES = 'The fixed rules on this phone wrote this summary.';
const WHY: Record<string, string> = { LIMIT: 'Today’s free requests for this AI are used up.', FULL: 'The AI service is full just now.', SLOW: 'The AI took too long.', OFFLINE: 'There was no connection to the AI.', NEEDS_KEY: 'This AI is not set up yet.', SIGN_IN: 'You are not signed in, so the AI could not be asked.', NOT_ADMIN: 'This account may not ask the AI.', BAD_ANSWER: 'The answer of the AI could not be used.', INVALID: 'The AI did not take the request.', NOTHING_TO_SEND: 'Nothing in this class was fit to send to an AI.' };
const bytes = (t: string): number => { let n = 0; for (const c of t) { const p = c.codePointAt(0)!; n += p < 0x80 ? 1 : p < 0x800 ? 2 : p < 0x10000 ? 3 : 4; } return n; };
const isForm = (a: unknown): a is ClassSummaryAnswer => !!a && typeof a === 'object' && typeof (a as { ok?: unknown }).ok === 'boolean';
const ORDER: Line['part'][] = ['done', 'worked', 'hard', 'child', 'important', 'next', 'parent'];

export const summarise: Summarise = async (info, words, ai, gate: Gate): Promise<Summary> => {
  const start = Date.now(), { names, known } = hiding(info), r = await read(info, words, names, known), rules = r.lines, dropped: Summary['dropped'] = [], sent: Sent[] = [], own: Own[] = []; let note: string | null = null;
  const show = (t: string) => t.replace(LABEL, l => names.children.find((_, i) => labelOf(i) === l) ?? 'a child');
  if (ai !== 'rules' && AI_OFF !== null) note = `${AI_OFF} ${RULES}`;
  else if (ai === 'phone-ai') note = `The phone’s own AI is not built in yet. ${RULES}`;
  else if (ai !== 'rules') {
    const asked = pick(info, ai, r, names, known, await heldBack(r.marks, breather()));
    if (!asked) note = `${WHY.NOTHING_TO_SEND} ${RULES}`;
    else {
      const { request, passages } = asked, body = JSON.stringify(request), at = Date.now(); let answer: ClassSummaryAnswer | null = null; try { const a: unknown = await gate.words(request); if (isForm(a)) answer = a; } catch { /* What went wrong may hold words of the class, so it is not repeated. */ }
      // bytesOut 0: prepared, but it never left. bytesIn 0: no answer came, so nobody knows whether it arrived.
      const went = (answer && typeof answer.sent === 'string' && answer.sent) || null, why = answer && !answer.ok ? answer.code : null, stayed = why === 'SIGN_IN' && !went;
      sent.push({ ai, body: went ?? body, bytesOut: stayed ? 0 : bytes(body), bytesIn: answer && !stayed && why !== 'OFFLINE' ? bytes(JSON.stringify(answer)) : 0, ms: Date.now() - at });
      if (!answer) note = `The AI could not be asked. ${RULES}`; else if (!answer.ok) note = `${WHY[answer.code] ?? 'The AI could not be used.'} ${RULES}`;
      else {
        const checked = checkClassLines(answer.lines, request.passages, { children: request.children, skills: request.skills, plan: request.plan });
        for (const d of [...(Array.isArray(answer.dropped) ? answer.dropped : []), ...(checked?.dropped ?? [])]) if (d && d.why === CLASS_CUT) note = 'The answer of the AI was cut off. Its complete lines are here, beside those of the fixed rules on this phone.'; else if (d && typeof d.text === 'string' && typeof d.why === 'string') dropped.push({ text: show(d.text), why: d.why });
        // A line of the AI is added, it never replaces one of the rules: the same words stand once, as the rules' line, and only the room the rules leave is the AI's.
        let had = 0; for (const l of checked?.lines ?? []) {
          const line = believe(l, passages, r, names, show); if (typeof line === 'string') { dropped.push({ text: show(l.text), why: line }); continue; }
          const beside = [...rules, ...own].filter(x => x.part === line.part && x.child === line.child); if (beside.some(x => key(x.quote) === key(line.quote))) { had++; continue; }
          if (beside.length < (line.part === 'parent' ? 1 : LINES[line.part as keyof typeof LINES])) { own.push(line); r.stands.set(line, [passages.find(p => p.n === l.n)!.piece]); } else had++;
        }
        if (!own.length) note = `${had ? 'The AI added nothing to the lines of the fixed rules.' : checked ? 'No line of the AI held against the words that were said.' : WHY.BAD_ANSWER} ${RULES}`;
      }
    }
  }
  const shown = [...rules, ...own].sort((a, b) => ORDER.indexOf(a.part) - ORDER.indexOf(b.part) || a.from - b.from), under = new Set(shown.flatMap(l => r.stands.get(l)!.flatMap(piecesIn)));
  // Nothing is silent: whatever stands under no line that is shown is listed, but for the closed list of sentences that only run the class (decision 19e).
  const later = r.more.filter(x => !x.pieces.every(p => under.has(p))), aside = new Set(later.flatMap(x => x.pieces));
  dropped.push(...[...r.pieces.filter(p => !under.has(p) && !aside.has(p) && !onlyRuns(p)).map(p => { const { quote: text, from, to } = sourceOf(p); const kid = r.perhaps.get(p); return { text, why: kid !== undefined && !r.heard.has(kid) ? `${PERHAPS}${names.children[kid]}` : UNCLEAR, from, to }; }), ...later.map(({ text, from, to }) => ({ text, why: MORE, from, to })), ...r.wordless.map(u => ({ text: u.words.map(w => w.text).join(' '), why: UNCLEAR, from: u.from, to: u.to }))].sort((a, b) => a.from - b.from));
  // Whoever can be read in the words of a moment was named, also where the rules are not sure enough for a line: a doubtful word, or a name that is a word too.
  const named = new Set([...r.heard, ...shown.flatMap(l => (l.part === 'important' ? names.find(l.text).flatMap(f => f.kid ?? f.near ?? []) : []))]);
  const lines = shown.map((l, i): Line => ({ id: `l${i + 1}`, ...l }));
  return { classId: words.classId, engine: words.engine, ai, lines, nothingHeard: info.children.filter((_, i) => !named.has(i)), dropped, sent, ms: Date.now() - start, note };
};
