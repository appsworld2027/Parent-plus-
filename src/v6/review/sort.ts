// The coach's words become lines for the class, a child, the coach and the next class (10-V6.6-CHANGES 4.4). Fixed rules, the prototype's own: they work without any service, and take what the service left over.
// Names, sentences and safety words are read by the files the server uses too, so phone and server give one answer. A name that only one child of the class fits, but not without doubt, stands on that child as a guess, marked; everything else is asked, and a safety line always (P314, 28 Dec 2026). Pure.
import { ownActivityKey, type NoteSource, type SafetyKind, type SkillValue } from '../../contracts/classReview';
import { THEMES, type SortAnswer } from '../../contracts/reviewAi';
import { shipped, type Words } from '../../library';
import { childNamesOf } from '../../shared/childNames';
import { disguise, labelOf, roleBefore, type Disguise } from '../../../supabase/functions/_shared/review/names';
import { A_DAY, safetyOf, strangerIn } from '../../../supabase/functions/_shared/review/safe';
import { closed, onlyWith, plainly, standing as standingOf, tangled, type Standing } from '../../../supabase/functions/_shared/review/doer';
import { readMaterial } from '../../../supabase/functions/_shared/review/material';
import { onlyAWord } from '../memory/names';
import { newId } from '../students/newId';

export type Child = { id: string; name: string };
export type Act = { key: string; name: string };
export type SortContext = {
  /** The children of this class date. */ children: Child[]; /** Everybody else the coach may read: a name of theirs is asked, not taken for a word. */ everyone: Child[];
  /** The stages of the class's plan. */ activities: Act[]; /** The words of that lesson (`plan.observe`). */ skills: string[]; way: 'said' | 'wrote'; /** The second at which the word at this place was said. */ second?: (from: number) => number | null;
};
export type DraftLine = {
  id: string; section: 'class' | 'student' | 'you' | 'next'; student: string | null; text: string; quote: string | null; from: number | null; at: number | null; source: NoteSource; on: boolean; edited: boolean; /** The only child who fits, but not without doubt: `said` is the name or the "he" it was taken from. The coach sees the mark and the words, and takes it off with one tap. */ guess: boolean;
  /** A question: these children it may be; none with `unknown`: a name that is not on the list. `key`: lines that one answer settles. */ ask: string[]; unknown: boolean; said: string | null; key: string | null;
  activity: Act | null; worked: boolean | null; skills: { skill: string; value: SkillValue }[]; theme: string | null; safety: SafetyKind | null; /** Words of it that only one of two listeners heard. */ unsure?: string[]; /** The same words as the other listener heard them. */ other?: string; /** It is saved already, as a moment that waits for this review. */ waiting?: boolean; /** Not made from the words on this screen (a moment that was moved, a line of an earlier save): sorting or recording again leaves it. */ own?: boolean; /** Changed since it was saved. */ touched?: boolean; /** A guess the coach has had in sight, with its mark and words. */ seen?: boolean; /** A question about several children: the words as they stand on the page of each. */ whose?: Record<string, string>; capture?: string | null;
};
export const kindOf = (l: DraftLine): 'ask' | 'line' => (l.ask.length || l.unknown ? 'ask' : 'line');
export const ALWAYS = ['Confidence', 'Focus', 'Engagement'] as const;

const clean = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLocaleLowerCase(), partsOf = (s: string) => clean(s).replace(/['’]s\b/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const first = (s: string) => s.trim().split(/\s+/)[0] ?? '', capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1), escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LABEL = /\bChild [A-Z]{1,2}(?![A-Za-z])/g;
/** Every spelling of a child the app knows for certain. */
const namesOf = (c: Child): string[] => childNamesOf([c]).map(n => (typeof n === 'string' ? n : n.name));
const writtenAs = (said: string, c: Child): boolean => { const own = new Set(namesOf(c).flatMap(partsOf)), words = partsOf(said); return words.length > 0 && words.every(w => own.has(w) || (w.endsWith('s') && own.has(w.slice(0, -1)))); };
/** How a child is called on the screen: the first name, or the whole one where two share it. */
export const callOf = (c: Child, children: readonly Child[]): string => (children.filter(x => clean(first(x.name)) === clean(first(c.name))).length > 1 ? c.name : first(c.name));

/* ---------- who is meant ---------- */
type Ref = { label: string; said: string; /** On another child's page. */ mate: string; /** The same in a safety line. */ mateSafe: string; /** Somebody of the academy. */ listed: boolean; child: Child | null; guess: boolean; ask: string[]; unknown: boolean; key: string };
const bookOf = (ctx: SortContext): Disguise => disguise(ctx.children.map(c => ({ id: c.id, names: namesOf(c) })), ctx.everyone.map(c => c.name), ctx.activities.map(a => a.name), ctx.way === 'wrote');
/** Whoever stands in these words, each spelling for itself, and the words with "Child A" in the place of each. Two children whose names sound alike are two questions, each as it was said. */
function refsIn(text: string, names: Disguise, ctx: SortContext): { refs: Ref[]; sent: string } {
  const hidden = names.hide(text), out = new Map<string, Ref>(), all = [...ctx.children, ...ctx.everyone], firsts = new Set(all.map(c => clean(first(c.name)))); let sent = '', at = 0;
  for (const m of hidden.text.matchAll(LABEL)) {
    const who = names.who(m[0]); if (!who) continue; const [from, end] = hidden.back(m.index, m.index + m[0].length); if (from < at || onlyAWord(text, from, end)) continue; let to = end, said = text.slice(from, to);
    // "The Sock Race worked": a thing with a capital, no child.
    if (!who.ids.length && /(?<!\p{L})(?:the|our|an?)\s+(?:\p{Lu}\p{L}*\s+)*$/iu.test(text.slice(0, from))) continue;
    // "Rehan Shah", where Rehan is a Khan: somebody else, or a slip. One question.
    const more = who.ids.length ? /^ (\p{Lu}[\p{L}\p{M}]+)/u.exec(text.slice(to)) : null, stranger = !!more && !firsts.has(clean(more[1])) && !who.ids.some(i => { const c = all.find(x => x.id === i); return !!c && writtenAs(more[1], c); }); if (stranger) { to += more![0].length; said = text.slice(from, to); }
    const one = who.ids.length === 1 ? ctx.children.find(c => c.id === who.ids[0]) ?? null : null, sure = !!one && who.sure && !stranger && writtenAs(said, one), likely = !!one && !stranger && (who.guess || who.sure), id = `${m[0]} ${clean(said)}${who.ids.length > 1 ? ` ${from}` : ''}`; // of two Miras each may be the other
    const ref = out.get(id) ?? { label: labelOf(out.size), said, mate: names.mate(m[0], false, true), mateSafe: names.mate(m[0], true, true), listed: who.listed, child: sure || likely ? one : null, guess: !sure, ask: sure || likely ? [] : who.ids, unknown: !who.ids.length, key: who.ids.length > 1 ? `one:${newId()}` : `said:${clean(said)}` }; out.set(id, ref);
    sent += text.slice(at, from) + ref.label; at = to;
  }
  return { refs: [...out.values()], sent: (sent + text.slice(at)).replace(/\s+/g, ' ') };
}
/** The part of a sentence that is about each child: from their name to the next one who does something. One who is only mentioned gets the whole clause, and no skill from it. */
function partsIn(bare: string, refs: readonly Ref[]): Map<string, { text: string; about: string | null }> {
  const has = (text: string, l: string) => new RegExp(`${l}(?![A-Za-z])`).test(text), out = new Map<string, { text: string; about: string | null }>();
  const both = new RegExp(`^(?:${LABEL.source}(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+))+${LABEL.source}\\s+(?:(?:both\\s+)?(?:were|are|seemed)\\s+)?(.+)$`).exec(bare)?.[1];
  if (both && !refs.some(r => has(both, r.label))) { refs.forEach(r => out.set(r.label, { text: both, about: both })); return out; }
  const cuts = [0, ...[...bare.matchAll(/\s*[,;]\s*(?:(?:and|but|so(?=\s+Child [A-Z]))\s+)?|\s+(?:and|but)\s+|\s+so\s+(?=(?:today\s+)?Child [A-Z])/gi)].map(m => m.index + m[0].length)], clauses = cuts.map((from, i) => ({ from, to: cuts[i + 1] ?? bare.length })), said = (c: { from: number; to: number }) => bare.slice(c.from, c.to).replace(/\s*(?:[,;]|\b(?:and|but))*\s*(?:and|but|so)?\s*$/i, '');
  const LEAD = /^(?:(?:today|yesterday|then|also|later|first|again|while|when|so|now|I think)\s+)*(Child [A-Z]{1,2})(?![A-Za-z])/i; const owned: { label: string; from: number; to: number }[] = [];
  for (const c of clauses) { const lead = LEAD.exec(bare.slice(c.from, c.to))?.[1]; const owner = owned[owned.length - 1]; if (lead && lead !== owner?.label) owned.push({ label: lead, from: c.from, to: c.to }); else if (owner) owner.to = c.to; }
  for (const r of refs) {
    const text = owned.filter(o => o.label === r.label).map(said).filter(x => x.replace(r.label, '').trim()).join(', '), inside = clauses.find(c => has(bare.slice(c.from, c.to), r.label))!;
    out.set(r.label, text ? { text, about: text } : { text: said(inside), about: null });
  }
  return out;
}
type Asked = Pick<DraftLine, 'ask' | 'unknown' | 'said' | 'key' | 'on' | 'student' | 'guess'>;
/** `how`: whether these words are about that child. A question that comes from the words and not from the spelling is answered for itself. */
const asked = (r: Ref | null, how: Standing = 'sure', own = false): Asked => {
  if (!r) return { ask: [], unknown: false, said: null, key: null, on: true, student: null, guess: false };
  if (!r.child || how === 'ask') return { ask: r.child ? [r.child.id] : r.ask, unknown: r.unknown, said: r.said, key: own || r.child ? `one:${newId()}` : r.key, on: false, student: null, guess: false };
  const guess = r.guess || how === 'guess'; return { ask: [], unknown: false, said: guess ? r.said : null, key: guess ? (r.guess ? r.key : `one:${newId()}`) : null, on: true, student: r.child.id, guess };
};
/** "He" or "she" right after this child: never more than a guess. One answer for the spelling settles it too. */
const later = (r: Ref, text: string, how: Standing): Asked => ({ ...asked(r, how === 'ask' ? 'ask' : 'guess'), ...(r.child && { said: pronounIn(text) }) });
const pronounIn = (text: string) => /(?<![\p{L}\p{M}])(?:s?he|his|hers?|him|usne|uska|uski|usko|use|woh|wo|vo|उसने|उसका|उसकी|उसको|उसे|वह|वो)(?![\p{L}\p{M}])/iu.exec(text)?.[0].toLowerCase() ?? '';

/* ---------- what is said about a skill ---------- */
const HARD = String.raw`(?:struggl\w*|difficult\w*|need(?:s|ed)?|trouble|problems?|practi[cs]e|unsure|hesitant|shy|nervous|distracted|lost|lose|losing|tired|upset|still)`, GOOD = String.raw`(?:confident|better|improv\w*|great|good|well|engaged|enjoy\w*|proud|brave|strong|excited|focused)`, SMOOTH = 'no (?:trouble|problems?|difficult\\w*)', NOT = String.raw`(?:not|never|no longer|hardly|\p{L}+n[’']t)`;
const rule = (s: string) => new RegExp(String.raw`(?<![\p{L}])(?:${s})(?![\p{L}])`, 'iu');
/** Going well, needs practice, or nothing where the words do not say: "was not shy" is no praise and no worry, and the coach taps it. A wrong direction would be worse than none. */
const EASIER = rule(String.raw`(?:no longer|less|not (?:so|as)) (?:shy|hesitant|nervous|distracted|unsure|tired|upset)`), UNSAID = rule(String.raw`${SMOOTH}|${NOT} (?:\p{L}+ ){0,2}?${HARD}`), LESS = rule(String.raw`${NOT} (?:\p{L}+ ){0,2}?${GOOD}|(?:no|little|less|without|lacks?|lacked) (?:\p{L}+ )?(?:focus|confidence|balance|control|attention|strength|interest)`), HARDER = rule(String.raw`${HARD}|not|never|hardly|(?<!\b(?:work|tr|practi[cs])\w*\s(?:really |very |so )?)hard`), WELL = rule(GOOD);
const wayOf = (clause: string): SkillValue | null => (EASIER.test(clause) ? 'up' : UNSAID.test(clause) ? null : LESS.test(clause) || HARDER.test(clause) ? 'work' : WELL.test(clause) ? 'up' : null);
const KNOWN: Record<string, RegExp> = { confidence: /confiden|hesitan|\bshy\b|unsure|nervous|brave/i, focus: /focus|concentrat|distract/i, engagement: /engag|enjoy|excited|joined in|took part/i, 'colour mixing': /colou?r/i, 'fine motor': /fine motor|grip|cutting/i, 'safe landing': /landing/i, 'first touch': /first touch|ball control/i, fitness: /fitness|stamina/i, teamwork: /team|sharing|passing/i };
/** The skill is named: each of its longer words, whatever its ending. Never more than that: the coach adds what is missing. */
const speaksOf = (skill: string, clause: string): boolean => { const known = KNOWN[skill.toLowerCase()]; if (known) return known.test(clause); const stems = skill.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 3).map(w => w.slice(0, 5)); return stems.length > 0 && stems.every(s => new RegExp(`(?<!\\p{L})${escaped(s)}`, 'iu').test(clause)); };
const PEOPLE = "(?:a classmate|classmates?|boys?|girls?|child|children|kids?|friends?|partners?|brothers?|sisters?|siblings?|babies|baby|others|everyone|everybody|someone|somebody|ones?|students?|players?|nobody|they|them|cousins?|groups?|teams?|mother|father|parents|mom|mum|mummy|dad|papa|bacch\\p{L}+|bachch\\p{L}+|bachh\\p{L}+|ladk\\p{L}+|dost\\p{L}*|बच्च[\\p{L}\\p{M}]+|लड़क[\\p{L}\\p{M}]+|दोस्त[\\p{L}\\p{M}]*|दूसर[\\p{L}\\p{M}]+)";
/** "Shy with the other children": they are only there. */
const WITH = new RegExp(`(?<!\\p{L})(?:with|near|beside|next to|in front of|around|for|to|from|by|than) (?:\\p{L}+ ){0,3}?${PEOPLE}(?![\\p{L}\\p{M}])(?!\\s+(?:who|that)(?!\\p{L}))`, 'giu'), SOMEBODY = rule(`${PEOPLE}|who`), IS_A = new RegExp(`((?<!\\p{L})(?:is|was|became) (?:a|an|the|such an?) (?:\\p{L}+ ){0,3}?)(?:boy|girl|child|kid|student|one|friend|partner|classmate|player)(?!\\p{L})(?!\\s+(?:who|that)(?!\\p{L}))`, 'giu') /* "is a shy boy": the child */, GOES_ON = /^\s*(?:,\s*(?:still|very|so|quite|too|all|both)(?!\p{L})|and\s+)(?!(?:was|is|did|became|got|seemed|needs?|needed|had|has|then)(?!\p{L}))/iu;
/** Without what is said of somebody else (P358, 28 Dec 2026): "helped a boy who was shy and nervous", "calmed a nervous friend". A mark less is better than another child's. */
function ofTheChild(text: string): string[] {
  let other = false; return [...text.replace(/^\s*(?:(?:and|but)\s+|,\s*)+/i, '').matchAll(/(?:^|\bbut\b|[,;]|\band\b)(?:(?!\bbut\b|[,;]|\band\b)[\s\S])*/gi)].flatMap(([said]) => { const c = said.replace(IS_A, '$1'); other = (other && GOES_ON.test(c)) || SOMEBODY.test(c.replace(WITH, '')); return other ? [] : [c.replace(WITH, '')]; });
}
export function skillsIn(text: string, skills: readonly string[]): DraftLine['skills'] {
  const found = new Map<string, SkillValue>(), all = [...new Map([...ALWAYS, ...skills].map(s => [s.toLowerCase(), s])).values()];
  for (const clause of ofTheChild(text)) { const value = wayOf(clause); if (value) for (const s of all) if (speaksOf(s, clause)) { found.delete(s); found.set(s, value); } }
  return [...found].map(([skill, value]) => ({ skill, value })).slice(0, 8);
}
export const themeOf = (text: string): string | null => (/expla|talk/i.test(text) && /too (much|long)|long/i.test(text) && !/\bnot\b|n[’']t\b/i.test(text) ? THEMES[0] : /every (child|one)|quiet|attention|turns/i.test(text) ? THEMES[1] : /rush|ran out|late|too (short|fast)|time/i.test(text) ? THEMES[2] : /well|better|good|happy|proud/i.test(text) ? THEMES[3] : null);

/** The safety kind of words the coach typed. */
export const safetyOfText = (text: string): SafetyKind | null => safetyOf(text) ?? safetyOf(text.replace(/\b(at|into|onto|on) (\p{Lu}\p{L}+)/gu, (said, at: string, who: string) => (A_DAY.test(who) ? said : `${at} him`)) /* a ball kicked at a child by name */);
/** Words with one child: as they stand. With two, only the short list of plain forms is sure; in their own part each is a marked guess, and where nobody can tell the parts apart both are asked (P314, 28 Dec 2026). */
const standingIn = (about: string | null, label: string, whole: string): Standing => {
  if (new Set(whole.match(LABEL)).size < 2 || plainly(whole) || about === null) return standingOf(whole, label);
  if (tangled(whole)) return 'ask'; if (!about.includes(label)) return 'guess'; return standingOf(about.replace(LABEL, l => (l === label ? l : 'it')), label) === 'ask' ? standingOf(about, label) : 'guess';
};
/* ---------- the sorting ---------- */
const ABOUT_ME = /\b(spent|should|could|talk\w*|expla\w*|rush\w*|forgot|gave|give|felt|feel|need|start\w*|let|kept|shout\w*|helped|time)\b/i, HE = /^(he|she)\b/i, SAYING = /^(?:(?:I (?:think|feel|felt)(?: that)?|maybe|overall|today),?\s+)+/i;
const WORKED = /^(?:the |our )?(.+?)\s+(worked|works|went|did not work|didn[’']t work|never worked|was a hit)\b(.*)$/i, NO_ACTIVITY = /\b(we|class|session|it|everything|lesson|children|kids|they|all|everyone|everybody)\b/i;
const actNamed = (name: string, ctx: SortContext): Act | null => { const key = ownActivityKey(name); return key ? ctx.activities.find(a => ownActivityKey(a.name) === key) ?? { key, name: capital(name.trim()) } : null; };
const actIn = (text: string, ctx: SortContext): Act | null => { const words = ` ${partsOf(text).join(' ')} `; return [...ctx.activities].sort((a, b) => b.name.length - a.name.length).find(a => partsOf(a.name).length && words.includes(` ${partsOf(a.name).join(' ')} `)) ?? null; };

/** The next class, and the coach about themself, in Hindi and Gujarati as well (P385). No native speaker has read these words. */
const NEXT = /\bnext (?:time|class|session|week)\b|(?<![\p{L}\p{M}])(?:अगली (?:बार|क्लास|कक्षा)|अगले (?:हफ़्ते|हफ्ते|सप्ताह|सेशन|सत्र)|agl[ie] (?:baar|bar|class|hafte|session)|(?:આગલી|આવતી|હવેની) (?:વખતે|વાર|ક્લાસ|વખત)|(?:આવતા|આગલા) (?:અઠવાડિયે|ક્લાસમાં)|a+vti vakhte|a+gli vakhte)(?![\p{L}\p{M}])/iu;
const MYSELF = /^(?:(?:आज|और|aaj|aur|આજે|અને),?\s+)?(?:मैंने|मैने|मैं|मुझे|मुझको|maine|mujhe|mujhko|મેં|મને|હું)(?![\p{L}\p{M}])/iu;

const PIECE = 480; // the database takes 500 letters a line
/** Dictation without a stop: cut between words, so that nothing is cut off later. */
function inPieces<S extends { text: string; from: number; to: number }>(s: S): S[] {
  if (s.text.length <= PIECE) return [s]; const out: S[] = [];
  for (let at = 0; at < s.text.length;) { let end = Math.min(s.text.length, at + PIECE); if (end < s.text.length) { const space = s.text.lastIndexOf(' ', end); if (space > at) end = space; } const text = s.text.slice(at, end).trim(); if (text) { const from = s.from + s.text.indexOf(text, at); out.push({ ...s, text, from, to: from + text.length }); } at = end; if (s.text[at] === ' ') at++; }
  return out;
}
/** Words as they stand on the page of one child: the own label goes from the front, every other child is "a classmate", and "uncle" or "driver" stays as the coach said it (P314). */
function onPage(text: string, own: string, refs: readonly Ref[], names: Disguise, safe: boolean): string {
  const of = (l: string) => refs.find(r => r.label === l), mine = (safe ? text : roleBefore(text, l => !!of(l) && !idsOf(of(l)!).length && of(l)!.mate !== of(l)!.said && !of(l)!.listed)).replace(new RegExp(`^${own}(?:[’']s)?\\s+(?:(?:was|is|seemed)\\s+)?`), '');
  return capital(names.show(mine, l => (l === own ? of(l)?.said : safe ? of(l)?.mateSafe : of(l)?.mate) ?? shipped('memory.a-classmate')).replace(/a classmate(?:,| and) a classmate/g, 'classmates').trim()) || capital(names.show(text, l => of(l)?.said ?? null));
}
const idsOf = (r: Ref): string[] => (r.child ? [r.child.id] : r.ask);
/** For a question about several children: the words on the page of each, and under '' on that of anybody else. */
const whoseOf = (bare: string, refs: readonly Ref[], names: Disguise, safe: boolean, children: readonly Child[]): Record<string, string> => Object.fromEntries([['', onPage(bare, '-', refs, names, safe)], ...[...new Set(refs.flatMap(idsOf))].flatMap(id => {
  // "Mira hit Meera": which of the two a child is, only the exact spelling says; else neither, for a wrong one would turn the sentence round.
  const may = refs.filter(r => idsOf(r).includes(id)), child = children.find(c => c.id === id), own = may.length > 1 ? may.filter(r => child && writtenAs(r.said, child)) : may; return own.length === 1 ? [[id, onPage(bare, own[0].label, refs, names, safe)] as const] : [];
})]);
const bareOf = (sent: string) => sent.replace(/[.।\s]+$/, '').replace(/^(?:and|but)\s+(?=\S)/i, '');
export function sortWords(words: string, ctx: SortContext): DraftLine[] {
  const names = bookOf(ctx), mate = shipped('memory.a-classmate'), source: NoteSource = ctx.way, out: DraftLine[] = []; let before: Ref | null = null;
  for (const s of readMaterial(words, names).sentences.flatMap(inPieces)) {
    const read = refsIn(s.text, names, ctx), at: { from: number; to: number } | null = s.safety && !read.refs.length && !(before && (s.guess || HE.test(s.text))) ? strangerIn(s.text) : null, said: string | null = at && s.text.slice(at.from, at.to);
    const { refs, sent }: { refs: Ref[]; sent: string } = at && said ? { refs: [{ label: labelOf(0), said, mate, mateSafe: said, listed: false, child: null, guess: true, ask: [], unknown: true, key: `said:${clean(said)}` }], sent: `${s.text.slice(0, at.from)}${labelOf(0)}${s.text.slice(at.to)}`.replace(/\s+/g, ' ') } : read, bare = bareOf(sent), called = (l: string) => refs.find(r => r.label === l)?.said ?? null, other = (l: string) => refs.find(r => r.label === l)?.mateSafe ?? mate, shown = (text: string) => names.show(text, called);
    const base: DraftLine = { id: newId(), section: 'class', student: null, text: capital(shown(bare)), quote: s.text.slice(0, 500), from: s.from, at: ctx.second?.(s.from) ?? null, source, on: true, edited: false, guess: false, ask: [], unknown: false, said: null, key: null, activity: null, worked: null, skills: [], theme: null, safety: s.safety };
    const forOne = (text: string, own: string) => onPage(text, own, refs, names, !!s.safety);
    const guess: boolean = !refs.length && !!before && (s.guess || HE.test(s.text));
    if (s.safety) {
      const one: Ref | null = refs.length === 1 ? refs[0] : guess ? before : null; before = one && standingOf(bare, refs.length ? one.label : null) !== 'ask' ? one : null;
      const several = one ? [] : [...new Set(refs.flatMap(idsOf))]; // "Rehan hit Aarav": nobody can say on whose page it belongs, so all of them are asked about
      out.push(one ? { ...base, ...asked(one, 'ask', true), section: 'student', text: guess ? capital(bare.replace(/^(he|she)\s+(?:(?:was|is|seemed)\s+)?/i, '')) : forOne(bare, one.label) } : several.length ? { ...base, section: 'student', text: capital(names.show(bare, other)), said: refs.find(r => r.child || r.ask.length)?.said ?? null, whose: whoseOf(bare, refs, names, true, ctx.children), ask: several, key: `one:${newId()}`, on: false } : refs.length ? { ...base, section: 'student', text: capital(names.show(bare, other)), said: refs[0].said, whose: whoseOf(bare, refs, names, true, ctx.children), unknown: true, key: `one:${newId()}`, on: false } /* two of another class: asked too */ : base); continue;
    }
    if (refs.length) {
      const plain = refs.length > 1 && refs.every(r => r.child && !r.guess) ? closed(bare) : null, parts = refs.length > 1 ? plain ? new Map([...plain].map(([l, text]) => [l, { text, about: text }])) : partsIn(bare, refs) : null;
      for (const r of refs.filter(x => refs.length === 1 || !onlyWith(bare, x.label))) { const { text, about } = parts?.get(r.label) ?? { text: bare, about: bare }, how = plain?.has(r.label) ? 'sure' : standingIn(about, r.label, bare); out.push({ ...base, ...asked(r, how), id: newId(), section: 'student', text: forOne(text, r.label), skills: about ? skillsIn(names.show(about, l => (l === r.label ? called(l) : mate)), ctx.skills) : [], activity: actIn(shown(text), ctx) }); }
      before = refs.length === 1 && standingOf(bare, refs[0].label) !== 'ask' ? refs[0] : null; continue;
    }
    if (guess) { const how = standingOf(bare, null); out.push({ ...base, ...later(before!, s.text, how), section: 'student', text: capital(bare.replace(/^(he|she)\s+(?:(?:was|is|seemed)\s+)?/i, '')), skills: skillsIn(s.text, ctx.skills), activity: actIn(s.text, ctx) }); if (how === 'ask') before = null; continue; }
    before = null;
    if (NEXT.test(s.text)) { out.push({ ...base, section: 'next' }); continue; }
    if (/(?<![\p{L}])i(?![\p{L}.])/iu.test(s.text) && ABOUT_ME.test(s.text) || MYSELF.test(s.text)) { out.push({ ...base, section: 'you', text: capital(base.text.replace(/^(I think|I feel|I felt|Maybe)\s+(that\s+)?/i, '')), theme: themeOf(s.text) }); continue; }
    const w = WORKED.exec(shown(bare).replace(SAYING, ''));
    if (w && w[1].length < 40 && !NO_ACTIVITY.test(w[1])) { const activity = actIn(w[1], ctx) ?? actNamed(w[1], ctx); out.push({ ...base, activity, worked: activity ? !(/n[’']t|not|never/i.test(w[2]) || /\b(badly|poorly|slowly|wrong|nowhere|too (?:long|slow|fast))\b/i.test(w[3])) : null, text: capital(base.text.replace(SAYING, '').replace(/^the /i, '')) }); continue; }
    out.push({ ...base, activity: actIn(s.text, ctx), text: capital(base.text.replace(/^today,?\s+/i, '').replace(/^we\s+(?=worked)/i, '')) });
  }
  return out;
}

/** One of two children with this name: only they can be meant. Any other question may be about anybody, or no child. */
export const oneOfTwo = (l: DraftLine): boolean => l.ask.length > 1 && !l.safety /* harm is never left out, and may be about anybody */;
/** The mark of V6 for "he" and "she"; for a name it says the name. */
export const saidHe = (l: DraftLine): boolean => !l.said || pronounIn(l.said) === l.said;
/** "Not Aarav": the guess is taken off the child, and the coach is asked. */
export const notThem = (lines: readonly DraftLine[], id: string): DraftLine[] => lines.map(l => (l.id !== id || !l.guess || !l.student ? l : { ...l, ask: [l.student], unknown: false, student: null, on: false, guess: false, touched: true, key: l.key && !saidHe(l) ? l.key : `one:${newId()}` /* who "he" was says nothing about the name before it */ }));
/** The coach says who is meant: a child, or null: "Not a child", and of two children of one name "Leave it out". One answer settles every line with that spelling; two children of one name are asked each time. */
export function answerAsk(lines: readonly DraftLine[], at: number, student: string | null): DraftLine[] {
  const key = lines[at]?.key;
  return lines.flatMap((l, i) => (i !== at && (!key || l.key !== key) ? [l] : student === null && oneOfTwo(l) ? [] : [{ ...l, ask: [], unknown: false, key: null, student, on: true, guess: false /* the coach has said it */, ...(l.student && l.student !== student && { touched: true /* an idea about the other child goes */ }), whose: undefined, ...(student ? { section: 'student' as const, text: l.whose?.[student] ?? l.whose?.[''] ?? l.text } : { section: 'class' as const, skills: [], text: capital((l.quote ?? l.text).replace(/[.।\s]+$/, '').replace(/^(?:and|aur|और)\s+(?=\S)/iu, '')) }) }]));
}

/* ---------- what review-sort answered ---------- */
export type Idea = { key: string; text: string; /** The line it follows from. */ line: string; /** The AI service gave it. Left out: a fixed rule of the app, which is not called AI. */ ai?: true };
export function fromAnswer(answer: SortAnswer, words: string, ctx: SortContext): { lines: DraftLine[]; ideas: Idea[] } {
  const names = bookOf(ctx), book = new Map(ctx.skills.concat(ALWAYS).map(s => [s.toLowerCase(), s])), ids = new Map<string, string>(), out: DraftLine[] = [];
  for (const l of [...answer.lines].sort((a, b) => a.from - b.from)) {
    const { refs, sent } = refsIn(l.quote, names, ctx), child = l.student && ctx.children.some(c => c.id === l.student) ? l.student : null, meant = child ? [child] : l.ask.filter(a => ctx.children.some(c => c.id === a)); let who = asked(null);
    if (l.section === 'student') {
      const before = [...out].reverse().find(x => x.said && x.key?.startsWith('said:') && meant.length === 1 && (x.student === meant[0] || x.ask.join() === meant[0])), he = refs.length ? '' : pronounIn(l.quote), named = refs.find(r => r.child && r.child.id === meant[0]);
      if (child && !l.safety) { const guess = l.guess || !named || named.guess, said = named?.said ?? l.unknown ?? (he || refs[0]?.said || null); who = { ask: [], unknown: false, student: child, on: true, guess, said: guess ? said : null, key: !guess ? null : named?.guess ? named.key : before?.key ?? `one:${l.id}` }; }
      else {
        // The phone's own question for the same word, so that one answer settles every line with it; a question the words themselves raise, or a safety line, stands alone.
        const same = child ? undefined : refs.find(r => !r.child && (meant.length ? r.ask.some(a => meant.includes(a)) && (!l.safety || meant.every(a => r.ask.includes(a))) : r.unknown));
        who = same ? asked(same, 'ask', !!l.safety) : { ask: meant, unknown: !meant.length, said: l.unknown ?? named?.said ?? (he || refs[0]?.said || ''), key: `one:${l.id}`, on: false, student: null, guess: false };
      }
    }
    const id = newId(); ids.set(l.id, id); const activity = ctx.activities.find(a => a.key === l.activity) ?? null;
    out.push({ id, section: l.section, text: l.text, quote: l.quote, from: l.from, at: ctx.second?.(l.from) ?? null, source: ctx.way, edited: false, ...who, activity, worked: l.section === 'class' && activity ? l.worked : null, skills: l.section === 'student' ? l.skills.flatMap(s => { const skill = book.get(s.skill.toLowerCase()); return skill ? [{ skill, value: s.value }] : []; }) : [], theme: l.section === 'you' ? l.theme : null, safety: l.safety, ...(!child && (l.safety ? refs.length > 1 && l.section === 'student' : meant.length > 1 && refs.filter(r => r.child && meant.includes(r.child.id)).length > 1) && { whose: whoseOf(bareOf(sent), refs, names, !!l.safety, ctx.children) }) });
  }
  // Sentences that stand side by side are read together, so that "he" finds the child before it, also when a whole part of a long note comes back.
  const left = [...answer.rest].sort((a, b) => a.from - b.from).reduce<{ from: number; to: number }[]>((l, r) => { const was = l[l.length - 1]; if (was && !words.slice(was.to, r.from).trim()) was.to = r.to; else l.push({ from: r.from, to: r.to }); return l; }, []);
  const rest = left.flatMap(r => sortWords(words.slice(r.from, r.to), { ...ctx, second: at => ctx.second?.(r.from + at) ?? null }).map(l => ({ ...l, from: r.from + (l.from ?? 0) })));
  return { lines: [...out, ...rest].sort((a, b) => (a.from ?? 0) - (b.from ?? 0)), ideas: answer.ideas.flatMap((i, n) => { const line = ids.get(i.line); return line ? [{ key: `ai${n}`, text: i.text, line }] : []; }) };
}

/** At most four, each from a ticked line, never ticked in advance, never from a safety word or a question. `given`: those of review-sort, where it answered. */
export function ideasFor(lines: readonly DraftLine[], ctx: Pick<SortContext, 'children'>, t: Words, given?: readonly Idea[]): Idea[] {
  const on = lines.filter(l => l.on && !l.safety && kindOf(l) === 'line' && l.text.trim()), out: Idea[] = [], add = (key: string, text: string, line: string) => { if (out.length < 4 && !out.some(x => x.key === key)) out.push({ key, text, line }); };
  if (given?.length) return given.filter(i => on.some(l => l.id === i.line)).slice(0, 4).map(i => ({ ...i, ai: true as const }));
  const name = (id: string | null) => { const c = ctx.children.find(x => x.id === id); return c ? callOf(c, ctx.children) : null; };
  for (const l of on) if (l.section === 'student') { const who = name(l.student); if (who) for (const s of l.skills) if (s.value === 'work' && s.skill !== 'Engagement') add(`w${l.student}${s.skill}`, t('review.idea-more-time', { name: who, skill: s.skill.toLowerCase() }), l.id); }
  for (const l of on) if (l.section === 'you' && l.theme === THEMES[0]) add('ex', t('review.idea-shorter'), l.id);
  for (const l of on) if (l.section === 'class' && l.activity && l.worked !== null) add(`a${l.activity.key}`, t(l.worked ? 'review.idea-earlier' : 'review.idea-change', { activity: l.activity.name.replace(/^\p{Lu}(?=\p{Ll})/u, x => x.toLocaleLowerCase()) }), l.id);
  for (const l of on) if (l.section === 'student' && /unsure|hesitan|\bshy\b|nervous/i.test(l.quote ?? l.text) && l.skills.some(s => s.skill === 'Confidence' && s.value === 'up')) { const who = name(l.student); if (who) add(`c${l.student}`, t('review.idea-early-win', { name: who }), l.id); }
  return out;
}
