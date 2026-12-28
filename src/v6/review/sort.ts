// The coach's words become lines for the class, a child, the coach and the next class (10-V6.6-CHANGES 4.4). Fixed rules, the prototype's own: they work without any service, and take what the service left over.
// Names, sentences and safety words are read by the files the server uses too, so phone and server give one answer. A name that is not exactly one child's own is asked, never guessed. Pure.
import { ownActivityKey, type NoteSource, type SafetyKind, type SkillValue } from '../../contracts/classReview';
import { THEMES, type SortAnswer } from '../../contracts/reviewAi';
import { shipped, type Words } from '../../library';
import { childNamesOf } from '../../shared/childNames';
import { disguise, type Disguise } from '../../../supabase/functions/_shared/review/names';
import { readMaterial } from '../../../supabase/functions/_shared/review/material';
import { safetyOf } from '../../../supabase/functions/_shared/review/safe';
import { newId } from '../students/newId';

export type Child = { id: string; name: string };
export type Act = { key: string; name: string };
export type SortContext = {
  /** The children of this class date. */ children: Child[]; /** Everybody else the coach may read: a name of theirs is asked, not taken for a word. */ everyone: Child[];
  /** The stages of the class's plan. */ activities: Act[]; /** The words of that lesson (`plan.observe`). */ skills: string[]; way: 'said' | 'wrote'; /** The second at which the word at this place was said. */ second?: (from: number) => number | null;
};
export type DraftLine = {
  id: string; section: 'class' | 'student' | 'you' | 'next'; student: string | null; text: string; quote: string | null; from: number | null; at: number | null; source: NoteSource; on: boolean; edited: boolean; /** Taken from "he" or "she". */ guess: boolean;
  /** A question: these children it may be; none with `unknown`: a name that is not on the list. `key`: lines that one answer settles. */ ask: string[]; unknown: boolean; said: string | null; key: string | null;
  activity: Act | null; worked: boolean | null; skills: { skill: string; value: SkillValue }[]; theme: string | null; safety: SafetyKind | null; /** It is saved already, as a moment that waits for this review. */ waiting?: boolean; /** Changed since it was saved. */ touched?: boolean; capture?: string | null;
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
type Ref = { label: string; said: string; child: Child | null; ask: string[]; unknown: boolean; key: string };
const bookOf = (ctx: SortContext): Disguise => disguise(ctx.children.map(c => ({ id: c.id, names: namesOf(c) })), ctx.everyone.map(c => c.name), ctx.activities.map(a => a.name));
function refsIn(text: string, names: Disguise, ctx: SortContext): Ref[] {
  const hidden = names.hide(text), out = new Map<string, Ref>();
  for (const m of hidden.text.matchAll(LABEL)) {
    const who = names.who(m[0]); if (!who || out.has(m[0])) continue; const [from, to] = hidden.back(m.index, m.index + m[0].length), said = text.slice(from, to);
    // "The Sock Race worked": a thing with a capital, no child.
    if (!who.ids.length && /(?<!\p{L})(?:the|our|an?)\s+(?:\p{Lu}\p{L}*\s+)*$/iu.test(text.slice(0, from))) continue; const one = who.ids.length === 1 ? ctx.children.find(c => c.id === who.ids[0]) ?? null : null, sure = !!one && who.sure && writtenAs(said, one);
    out.set(m[0], { label: m[0], said, child: sure ? one : null, ask: sure ? [] : who.ids, unknown: !who.ids.length, key: who.ids.length > 1 ? `one:${newId()}` : `said:${clean(said)}` });
  }
  return [...out.values()];
}
type Asked = Pick<DraftLine, 'ask' | 'unknown' | 'said' | 'key' | 'on' | 'student'>;
const asked = (r: Ref | null): Asked => (r && !r.child ? { ask: r.ask, unknown: r.unknown, said: r.said, key: r.key, on: false, student: null } : { ask: [], unknown: false, said: null, key: null, on: true, student: r?.child?.id ?? null });

/* ---------- what is said about a skill ---------- */
const NEG = /\b(not|never|hardly|less|struggl\w*|(?<!\b(?:work|tr|practi[cs])\w*\s(?:really |very |so )?)hard|difficult\w*|needs?|practice|unsure|hesitant|shy|nervous|distracted|lost|tired|upset|still)\b|n[’']t\b/i, POS = /\b(more confident|confident|better|improv\w*|great|good|well|engaged|enjoy\w*|proud|brave|strong|excited|focused|focus)\b/i, UNN = /\bno longer\b|\bless (shy|hesitant|nervous|distracted|unsure)\b/i;
const KNOWN: Record<string, RegExp> = { confidence: /confiden|hesitan|\bshy\b|unsure|nervous|brave/i, focus: /focus|concentrat|distract/i, engagement: /engag|enjoy|excited|joined in|took part/i, 'colour mixing': /colou?r/i, 'fine motor': /fine motor|grip|cutting/i, 'safe landing': /landing/i, 'first touch': /first touch|ball control/i, fitness: /fitness|stamina/i, teamwork: /team|sharing|passing/i };
/** The skill is named: each of its longer words, whatever its ending. Never more than that: the coach adds what is missing. */
const speaksOf = (skill: string, clause: string): boolean => { const known = KNOWN[skill.toLowerCase()]; if (known) return known.test(clause); const stems = skill.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 3).map(w => w.slice(0, 5)); return stems.length > 0 && stems.every(s => new RegExp(`(?<!\\p{L})${escaped(s)}`, 'iu').test(clause)); };
export function skillsIn(text: string, skills: readonly string[]): DraftLine['skills'] {
  const found = new Map<string, SkillValue>(), all = [...new Map([...ALWAYS, ...skills].map(s => [s.toLowerCase(), s])).values()];
  for (const clause of text.split(/\bbut\b|[,;]|\band\b/i)) { const value = UNN.test(clause) ? 'up' : NEG.test(clause) ? 'work' : POS.test(clause) ? 'up' : null; if (value) for (const s of all) if (speaksOf(s, clause)) { found.delete(s); found.set(s, value); } }
  return [...found].map(([skill, value]) => ({ skill, value })).slice(0, 8);
}
export const themeOf = (text: string): string | null => (/expla|talk/i.test(text) && /too (much|long)|long/i.test(text) ? THEMES[0] : /every (child|one)|quiet|attention|turns/i.test(text) ? THEMES[1] : /rush|ran out|late|too (short|fast)|time/i.test(text) ? THEMES[2] : /well|better|good|happy|proud/i.test(text) ? THEMES[3] : null);

/** The safety kind of words the coach typed. */
export const safetyOfText = (text: string): SafetyKind | null => safetyIn({ text, safety: safetyOf(text) }, text);
/** "Kicked the ball" is football, not harm (P314, 28 Dec 2026). Asked again without it, so "kicked the ball at Aarav and hurt him" stays, and so does a ball kicked at somebody. The same rule as the server's safe.ts: tests/support/reviewSafetyWords.ts asks both. */
const BALL = /(?<![\p{L}])kick(?:s|ed|ing)?\s+(?:(?:the|a|his|her|their|my|our)\s+)?(?:\p{L}+\s+){0,2}?(?:foot)?balls?(?![\p{L}])(?!\s+(?:\p{L}+\s+)?(?:at|into|onto|in|on)\s+(?:him|her|them|me|his|their|another|someone|somebody|a (?:child|boy|girl|kid|classmate)|the (?:others?|children|kids|coach))(?![\p{L}]))/giu;
const safetyIn = (s: { text: string; safety: SafetyKind | null }, shownAsHim: string): SafetyKind | null => (s.safety && BALL.test(s.text) ? (BALL.lastIndex = 0, safetyOf(s.text.replace(BALL, 'played')) ?? safetyOf(shownAsHim.replace(BALL, 'played'))) : s.safety);

/** The safety kind of words the coach typed. */
export const safetyOfText = (text: string): SafetyKind | null => safetyOf(text) ?? safetyOf(text.replace(/\b(at|into|onto|on) \p{Lu}\p{L}+/gu, '$1 him') /* a ball kicked at a child by name */);
/* ---------- the sorting ---------- */
const ABOUT_ME = /\b(spent|should|could|talk\w*|expla\w*|rush\w*|forgot|gave|give|felt|feel|need|start\w*|let|kept|shout\w*|helped|time)\b/i, HE = /^(he|she)\b/i;
const WORKED = /^(?:the |our )?(.+?)\s+(worked|went|did not work|didn[’']t work|was a hit)\b(.*)$/i, NO_ACTIVITY = /\b(we|class|session|it|everything|lesson|children|kids|they|all|everyone|everybody)\b/i;
const actNamed = (name: string, ctx: SortContext): Act | null => { const key = ownActivityKey(name); return key ? ctx.activities.find(a => ownActivityKey(a.name) === key) ?? { key, name: capital(name.trim()) } : null; };
const actIn = (text: string, ctx: SortContext): Act | null => { const words = ` ${partsOf(text).join(' ')} `; return [...ctx.activities].sort((a, b) => b.name.length - a.name.length).find(a => partsOf(a.name).length && words.includes(` ${partsOf(a.name).join(' ')} `)) ?? null; };

export function sortWords(words: string, ctx: SortContext): DraftLine[] {
  const names = bookOf(ctx), mate = shipped('memory.a-classmate'), source: NoteSource = ctx.way, out: DraftLine[] = []; let before: Ref | null = null;
  for (const s of readMaterial(words, names).sentences) {
    const refs = refsIn(s.text, names, ctx), bare = s.sent.replace(/[.।\s]+$/, ''), called = (l: string) => refs.find(r => r.label === l)?.said ?? names.who(l)?.said ?? null, shown = (text: string) => names.show(text, called);
    const base: DraftLine = { id: newId(), section: 'class', student: null, text: capital(shown(bare)), quote: s.text.slice(0, 500), from: s.from, at: ctx.second?.(s.from) ?? null, source, on: true, edited: false, guess: false, ask: [], unknown: false, said: null, key: null, activity: null, worked: null, skills: [], theme: null, safety: s.safety };
    const forOne = (text: string, own: string) => { const mine = text.replace(new RegExp(`^${own}(?:[’']s)?\\s+(?:(?:was|is|seemed)\\s+)?`), ''); return capital(names.show(mine, l => (l === own ? called(l) : mate)).replace(/a classmate(?:,| and) a classmate/g, 'classmates').trim()) || capital(shown(text)); };
    const guess: boolean = !refs.length && !!before && (s.guess || HE.test(s.text));
    if (s.safety) {
      const one: Ref | null = refs.length === 1 ? refs[0] : guess ? before : null; before = refs.length > 1 ? null : one;
      out.push(one ? { ...base, ...asked(one), section: 'student', guess, text: guess ? capital(bare.replace(/^(he|she)\s+(?:(?:was|is|seemed)\s+)?/i, '')) : forOne(bare, one.label) } : base); continue;
    }
    if (refs.length) {
      const has = (text: string, l: string) => new RegExp(`${l}(?![A-Za-z])`).test(text), others = (r: Ref) => refs.filter(x => x !== r), clauses = bare.split(/\s*(?:,|;|\bbut\b|\band\b)\s*/i).filter(c => c.trim());
      const both = new RegExp(`^(?:${LABEL.source}(?:\\s*,\\s*|\\s+and\\s+))+${LABEL.source}\\s+(?:(?:both\\s+)?(?:were|are|seemed)\\s+)?(.+)$`).exec(bare)?.[1], together = both && !refs.some(r => has(both, r.label)) ? both : null;
      for (const r of refs) {
        let part = bare, about: string | null = bare;
        if (refs.length > 1) { const own = clauses.find(c => has(c, r.label) && !others(r).some(o => has(c, o.label)) && c.trim().split(/\s+/).length > 3); part = together ?? own ?? clauses.find(c => has(c, r.label)) ?? bare; about = together ?? own ?? null; }
        const text = forOne(part, r.label); out.push({ ...base, ...asked(r), id: newId(), section: 'student', text, skills: about ? skillsIn(shown(about), ctx.skills) : [], activity: actIn(shown(part), ctx) });
      }
      before = refs.length === 1 ? refs[0] : null; continue;
    }
    if (guess) { out.push({ ...base, ...asked(before), section: 'student', guess: true, text: capital(bare.replace(/^(he|she)\s+(?:(?:was|is|seemed)\s+)?/i, '')), skills: skillsIn(s.text, ctx.skills), activity: actIn(s.text, ctx) }); continue; }
    before = null;
    if (/\bnext (time|class|session|week)\b/i.test(s.text)) { out.push({ ...base, section: 'next' }); continue; }
    if (/\bI\b/.test(s.text) && ABOUT_ME.test(s.text)) { out.push({ ...base, section: 'you', text: capital(base.text.replace(/^(I think|I feel|I felt|Maybe)\s+(that\s+)?/i, '')), theme: themeOf(s.text) }); continue; }
    const w = WORKED.exec(shown(bare));
    if (w && w[1].length < 40 && !NO_ACTIVITY.test(w[1])) { const activity = actNamed(w[1], ctx); out.push({ ...base, activity, worked: activity ? !(/n[’']t|not/i.test(w[2]) || /\b(badly|poorly|slowly)\b/i.test(w[3])) : null, text: capital(base.text.replace(/^the /i, '')) }); continue; }
    out.push({ ...base, activity: actIn(s.text, ctx), text: capital(base.text.replace(/^today,?\s+/i, '').replace(/^we\s+(?=worked)/i, '')) });
  }
  return out;
}

/** One of two children with this name: only they can be meant. Any other question may be about anybody, or no child. */
export const oneOfTwo = (l: DraftLine): boolean => l.ask.length > 1;
/** The coach says who is meant: a child, or null: "Not a child", and of two children of one name "Leave it out". One answer settles every line with that spelling; two children of one name are asked each time. */
export function answerAsk(lines: readonly DraftLine[], at: number, student: string | null): DraftLine[] {
  const key = lines[at]?.key;
  return lines.flatMap((l, i) => (i !== at && (!key || l.key !== key) ? [l] : student === null && oneOfTwo(l) ? [] : [{ ...l, ask: [], unknown: false, key: null, student, on: true, ...(student ? { section: 'student' as const } : { section: 'class' as const, guess: false, skills: [], text: (l.quote ?? l.text).replace(/[.।\s]+$/, '') }) }]));
}

/* ---------- what review-sort answered ---------- */
export type Idea = { key: string; text: string; /** The line it follows from. */ line: string };
export function fromAnswer(answer: SortAnswer, words: string, ctx: SortContext): { lines: DraftLine[]; ideas: Idea[] } {
  const names = bookOf(ctx), book = new Map(ctx.skills.concat(ALWAYS).map(s => [s.toLowerCase(), s])), ids = new Map<string, string>(), out: DraftLine[] = [];
  for (const l of [...answer.lines].sort((a, b) => a.from - b.from)) {
    const refs = refsIn(l.quote, names, ctx), child = l.student && ctx.children.some(c => c.id === l.student) ? l.student : null; let who = asked(null);
    if (l.section === 'student') {
      const named = refs.find(r => r.child?.id === child && child) ?? null, meant = child ? refs.find(r => r.ask.length === 1 && r.ask[0] === child) : refs.find(r => !r.child && (l.unknown ? r.unknown : r.ask.length > 0));
      const last = !named && !meant && child ? [...out].reverse().find(x => x.student === child || x.ask.includes(child)) : undefined;
      if (named) who = asked(named); else if (meant) who = asked(meant); else if (last && kindOf(last) === 'ask') who = { ask: last.ask, unknown: last.unknown, said: last.said, key: last.key, on: false, student: null };
      else if (child) who = { ...who, student: child }; else who = { ask: l.ask.filter(a => ctx.children.some(c => c.id === a)), unknown: !l.ask.length, said: l.unknown ?? '', key: `one:${l.id}`, on: false, student: null };
    }
    const id = newId(); ids.set(l.id, id); const activity = ctx.activities.find(a => a.key === l.activity) ?? null;
    out.push({ id, section: l.section, text: l.text, quote: l.quote, from: l.from, at: ctx.second?.(l.from) ?? null, source: ctx.way, edited: false, guess: l.guess, ...who, activity, worked: l.section === 'class' && activity ? l.worked : null, skills: l.section === 'student' ? l.skills.flatMap(s => { const skill = book.get(s.skill.toLowerCase()); return skill ? [{ skill, value: s.value }] : []; }) : [], theme: l.section === 'you' ? l.theme : null, safety: l.safety });
  }
  const rest = answer.rest.flatMap(r => sortWords(words.slice(r.from, r.to), { ...ctx, second: at => ctx.second?.(r.from + at) ?? null }).map(l => ({ ...l, from: r.from + (l.from ?? 0) })));
  return { lines: [...out, ...rest].sort((a, b) => (a.from ?? 0) - (b.from ?? 0)), ideas: answer.ideas.flatMap((i, n) => { const line = ids.get(i.line); return line ? [{ key: `ai${n}`, text: i.text, line }] : []; }) };
}

/** At most four, each from a ticked line, never ticked in advance, never from a safety word or a question. `given`: those of review-sort, where it answered. */
export function ideasFor(lines: readonly DraftLine[], ctx: Pick<SortContext, 'children'>, t: Words, given?: readonly Idea[]): Idea[] {
  const on = lines.filter(l => l.on && !l.safety && kindOf(l) === 'line' && l.text.trim()), out: Idea[] = [], add = (key: string, text: string, line: string) => { if (out.length < 4 && !out.some(x => x.key === key)) out.push({ key, text, line }); };
  if (given?.length) return given.filter(i => on.some(l => l.id === i.line)).slice(0, 4);
  const name = (id: string | null) => { const c = ctx.children.find(x => x.id === id); return c ? callOf(c, ctx.children) : null; };
  for (const l of on) if (l.section === 'student') { const who = name(l.student); if (who) for (const s of l.skills) if (s.value === 'work' && s.skill !== 'Engagement') add(`w${l.student}${s.skill}`, t('review.idea-more-time', { name: who, skill: s.skill.toLowerCase() }), l.id); }
  for (const l of on) if (l.section === 'you' && l.theme === THEMES[0]) add('ex', t('review.idea-shorter'), l.id);
  for (const l of on) if (l.section === 'class' && l.activity && l.worked !== null) add(`a${l.activity.key}`, t(l.worked ? 'review.idea-earlier' : 'review.idea-change', { activity: l.activity.name }), l.id);
  for (const l of on) if (l.section === 'student' && /unsure|hesitan|\bshy\b|nervous/i.test(l.quote ?? l.text) && l.skills.some(s => s.skill === 'Confidence' && s.value === 'up')) { const who = name(l.student); if (who) add(`c${l.student}`, t('review.idea-early-win', { name: who }), l.id); }
  return out;
}
