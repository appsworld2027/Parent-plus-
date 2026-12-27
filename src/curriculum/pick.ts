// The picker (06-CONTENT-LIBRARY.md section 9, rules 2 to 4): which item of a course, or of a coach type, fits this coach, and why. Plain rules: the same facts give the same answer, without a
// connection, and nothing is learned except from what the coach saved or put aside (V6-R-38). It never asks: a fact that is missing widens the choice. In a movement subject age, equipment and
// supervision are different: they are never relaxed, and a missing one means safe content only (packs/safety.ts holds the rules). Pure: no clock, no randomness; the date is passed in.
import { turnOf } from './hash';
import { BUILDS_ON, FIRST_LESSONS, gateActivity, SATISFIES, withinSafePre } from './packs/safety';
import type { Activity, AgeBand, CoachTypeEntry, CoachTypeId, CoachTypeLine, ExpertisePack, ItemTags, JourneyStage, Level, PackCode, PlaceType, SessionTemplate } from './types';

/** The coach's past with one item: the shape src/teaching keeps. `times` is how often it was put aside; unknown counts as "do not offer again". */
export type PastIdea = { id: string; state: string; date: string; savedOn?: string; times?: number };
export type CoachFacts = {
  /** Only turns the daily choice, so two coaches need not see the same idea. */ coachId: string; /** YYYY-MM-DD */ date: string;
  /** The coach's subject; for coach-type lines about one course. */ subject?: PackCode;
  specialisation?: string; ageBand?: AgeBand; level?: Level; /** Class length, or the most an idea may take. */ minutes?: number;
  placeType?: PlaceType; equipment?: readonly string[]; /** Kit the coach said this class does not have: it beats what is named, basic or taken for granted. */ lacks?: readonly string[]; coachType?: CoachTypeId; stage?: JourneyStage;
  /** Week of the month plan (1 to 4), and the lessons this class already had, oldest first. */ week?: number; taught?: readonly string[]; history?: readonly PastIdea[];
};
export type PickFact = 'specialisation' | 'ageBand' | 'level' | 'minutes' | 'placeType' | 'equipment' | 'coachType' | 'stage' | 'subject';
export type Pick<T> = {
  /** null: nothing here may be shown. Never fill the gap with another subject. */ item: T | null;
  /** Facts the item was made for. */ matched: PickFact[];
  /** Known facts nothing fitted, so they were left aside. Never age, equipment or place in a movement subject. */ widened: PickFact[];
  /** Safety facts that are not known, so only safe content was considered. */ missing: ('ageBand' | 'equipment')[];
  /** Saved or found useful before. */ liked: boolean;
  /** One line for logs and the Admin page; coaches' own wording comes from the copy library. */ reason: string;
};
type Item = { id: string; ageBands?: AgeBand[]; levels?: Level[]; minutes?: number; equipment?: string[]; tags?: ItemTags };
type Lists = { sessionTemplates: SessionTemplate; activities: Activity; roadmaps: ExpertisePack['roadmaps'][number]; feedbackWords: NonNullable<ExpertisePack['feedbackWords']>[number];
  parentQuestions: NonNullable<ExpertisePack['parentQuestions']>[number]; tips: NonNullable<ExpertisePack['tips']>[number]; growthIdeas: NonNullable<ExpertisePack['growthIdeas']>[number] };
export type PickOptions = { /** Choose the first that fits instead of a different one each day. */ first?: boolean; /** Ids to leave out, such as lessons used recently. */ skip?: readonly string[]; /** Lessons this class had: take the first it has not had, else the first of the list. */ taught?: readonly string[] };

const REPEAT_DAYS = 14;
const YOUNGEST: Record<AgeBand, number> = { '3-5': 3, '6-8': 6, '9-12': 9, '13+': 13 };
const LABEL: Record<PickFact, string> = { specialisation: 'specialisation', ageBand: 'age group', level: 'level', minutes: 'class length', placeType: 'place', equipment: 'equipment', coachType: 'way of working', stage: 'stage', subject: 'subject' };
const low = (s: string) => s.trim().toLowerCase();
const days = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const wordsOf = (x: Item): string => { const out: string[] = []; const walk = (v: unknown, k = '') => { if (typeof v === 'string') { if (!['id', 'kind'].includes(k)) out.push(v); } else if (Array.isArray(v)) v.forEach(e => walk(e, k)); else if (v && typeof v === 'object') for (const [n, e] of Object.entries(v)) if (!['tags', 'equipment', 'materials', 'ageBands', 'levels', 'observe', 'templateIds'].includes(n)) walk(e, n); }; walk(x); return out.join(' \n '); };

/** What each fact asks of an item. undefined = the item says nothing about it, so it fits everyone. */
function fits(x: Item, fact: PickFact, f: CoachFacts): boolean | undefined {
  const has = <T>(list: readonly T[] | undefined, v: T) => (list?.length ? list.includes(v) : undefined);
  switch (fact) {
    case 'specialisation': return x.tags?.specialisations?.length ? x.tags.specialisations.some(s => low(s) === low(f.specialisation!)) : undefined;
    case 'placeType': return has(x.tags?.placeTypes, f.placeType!);
    case 'coachType': return has(x.tags?.coachTypes, f.coachType!);
    case 'stage': return has(x.tags?.stages, f.stage!);
    case 'subject': return has(x.tags?.courses, f.subject!);
    case 'ageBand': return has(x.ageBands, f.ageBand!);
    case 'level': return has(x.levels, f.level!);
    case 'minutes': return x.minutes === undefined ? undefined : x.minutes <= f.minutes!;
    case 'equipment': { if (!x.equipment?.length) return undefined; const have = new Set([...f.equipment!].map(kitWord)); return x.equipment.every(e => have.has(kitWord(e))); }
  }
}
// "Mats", "mat" and "yoga mat" are one thing to a coach (QA Q280C-SAF-16). Other kit counts only by its own name.
const ALWAYS = ['open floor space', 'flat smooth floor'];
const youngestOf = (bands: AgeBand[]) => [...bands].sort((a, b) => YOUNGEST[a] - YOUNGEST[b])[0];
const THICK = 'thick mats'; // for falls: a kit item of its own that also does for every other mat, never the other way round
const kitWord = (e: string) => (SATISFIES.mats.includes(low(e)) ? 'mats' : low(e));
const bandsOf = (pack: ExpertisePack) => [...new Set([...pack.sessionTemplates, ...pack.activities].flatMap(x => x.ageBands))];
/** Outside movement a class older than the course goes on with its oldest work rather than nothing; never the other way round. */
function served(pack: ExpertisePack, band?: AgeBand): AgeBand | undefined {
  if (!band || pack.physical) return band; const has = bandsOf(pack); return (Object.keys(YOUNGEST) as AgeBand[]).filter(b => YOUNGEST[b] <= YOUNGEST[band] && has.includes(b)).pop() ?? band;
}
/** What the class has, worked out once for the gate and the ranking: what the coach named and what every class of the subject has, less what the coach said is not there. `ok` is whether an item may
 *  ask for this. While no kit is named a lesson may list mats for comfort; the skills whose safety depends on them are held back by the gate, which is never told of mats nobody named. */
function kitOf(pack: ExpertisePack, f: { ageBand?: AgeBand; equipment?: readonly string[]; lacks?: readonly string[] }) {
  const lacks = new Set((f.lacks ?? []).map(kitWord)), there = (list: readonly string[]) => list.map(kitWord).filter(e => !lacks.has(e) && !(e === THICK && lacks.has('mats'))).flatMap(e => (e === THICK ? [e, 'mats'] : [e])), basic = new Set(there([...ALWAYS, ...(pack.basicKit ?? [])]));
  const named = f.equipment?.length ? new Set([...there(f.equipment), ...basic]) : null, assumed = (e: string) => basic.has(kitWord(e)) || (withinSafePre([e]) && !lacks.has(kitWord(e)));
  return { has: [...(named ?? basic)], named: !!named, ok: (e: string) => (named ? named.has(kitWord(e)) && (!!f.ageBand || assumed(e)) : assumed(e)) };
}
/** May this be shown to this class at all? Movement subjects only; every unknown counts as the careful answer. */
function safe(pack: ExpertisePack, x: Item, f: CoachFacts, bands: AgeBand[]): boolean {
  // Naming one thing does not take away the floor, or what every class of the subject has. A skill still waits for the age.
  const kit = kitOf(pack, f), known = !!f.ageBand && (kit.named || !!pack.basicKit?.length);
  // Age not known: only what is made for the youngest this course serves. That is safe for older children too; the other way round is not.
  if (x.ageBands && !x.ageBands.includes(f.ageBand ?? youngestOf(bands))) return false;
  if ('supervised' in x && x.supervised !== true) return false;
  if (f.placeType && fits(x, 'placeType', f) === false) return false;
  if (!x.equipment) return true; // a month plan, a tip: no exercise of its own
  if (!x.equipment.every(kit.ok)) return false;
  // Skills need their age and kit; until both are known the rules of every specialisation apply (as before the gate in packs/safety.ts).
  return gateActivity(pack.code, wordsOf(x), { specialisation: known ? f.specialisation : 'all', ...(known ? { youngestAge: YOUNGEST[f.ageBand!], equipment: kit.has /* what the class has, never what the lesson lists */ } : {}) }).allowed;
}
/** What this lesson builds on and the class has not had (BUILDS_ON): each entry is one need, any lesson of it will do. */
export const needsOf = (pack: { code: string }, id: string, taught: readonly string[]): readonly (readonly string[])[] => (BUILDS_ON[pack.code]?.[id] ?? []).filter(need => !need.some(x => taught.includes(x)));
/** Does this lesson or activity still wait for the lessons that come first (packs/safety.ts)? A lesson of the list waits for those before it, everything else with this kit for all of them, and an idea made for a
 *  higher level also for the coach to say that level. Not told what the class had = it had nothing. */
export function waitsFor(pack: { code: string }, x: { id: string; equipment?: readonly string[]; levels?: readonly Level[] }, taught: readonly string[] = [], level: Level = 'beginner'): boolean {
  if (needsOf(pack, x.id, taught).length) return true;
  const first = FIRST_LESSONS[pack.code]; if (!first || !x.equipment?.some(e => low(e) === first.kit)) return false;
  const at = first.lessons.indexOf(x.id); return (at < 0 ? first.lessons : first.lessons.slice(0, at)).some(id => !taught.includes(id)) || (!!x.levels?.length && !x.levels.includes(level));
}
/** One of the first lessons cannot be given to this class (no mats to learn falling on): then nothing that builds on them is shown either, and the class stays in shoes. */
const stuck = (pack: ExpertisePack, f: CoachFacts, bands: AgeBand[]) => { const first = FIRST_LESSONS[pack.code]; return first && !first.lessons.every(id => pack.sessionTemplates.some(t => t.id === id && safe(pack, t, f, bands))) ? (x: Item) => !!x.equipment?.some(e => low(e) === first.kit) : () => false; };
const none = <T>(reason: string, missing: Pick<T>['missing'] = []): Pick<T> => ({ item: null, matched: [], widened: [], missing, liked: false, reason });

/** What the coach liked has two turns in each round and everything else one, half a round apart: it counts more, and the others still come (V6-R-38, QA-DEF-14999). With one or two ideas there is no room for that. */
const twiceLiked = <T>(list: readonly T[], liked: (x: T) => boolean): readonly T[] => (list.length < 3 ? list : list.flatMap((x, i) => { const other = list[(i + Math.ceil(list.length / 2)) % list.length]; return liked(other) ? [x, other] : [x]; }));
function choose<T extends Item>(all: readonly T[], f: CoachFacts, strict: PickFact[], missing: Pick<T>['missing'], o: PickOptions): Pick<T> {
  const past = new Map((f.history ?? []).map(h => [h.id, h]));
  let list = all.filter(x => { const h = past.get(x.id); return !(h?.state === 'not_relevant' && (h.times ?? 2) >= 2); });
  if (!list.length) return none('Everything here was put aside', missing);
  // The least telling fact gives way first. Strict facts never do.
  const asked = (['stage', 'coachType', 'equipment', 'level', 'minutes', 'placeType', 'specialisation', 'subject', 'ageBand'] as PickFact[]).filter(k => (k === 'equipment' ? !!f.equipment?.length : f[k] !== undefined && f[k] !== ''));
  const keep = new Set(asked), widened: PickFact[] = [], pass = () => list.filter(x => [...keep].every(k => fits(x, k, f) !== false));
  let left = pass();
  for (const k of asked) { if (left.length) break; if (strict.includes(k)) continue; keep.delete(k); widened.push(k); left = pass(); }
  if (!left.length) return none(`Nothing fits this ${strict.filter(k => keep.has(k)).map(k => LABEL[k]).join(' and ') || 'coach'}`, missing);
  // Facts given up on the way but not needed after all come back, so only the real misfit is left aside.
  for (const k of [...widened].reverse()) { keep.add(k); const back = pass(); if (back.length) { left = back; widened.splice(widened.indexOf(k), 1); } else keep.delete(k); }
  const skip = new Set(o.skip ?? []), notSkipped = left.filter(x => !skip.has(x.id)); if (notSkipped.length) left = notSkipped;
  const seen = (x: T) => past.get(x.id)?.date ?? '', liked = (x: T) => { const h = past.get(x.id); return !!h && h.state !== 'not_relevant' && (h.state === 'useful' || h.state === 'saved' || !!h.savedOn); };
  const matchedBy = (x: T) => [...keep].filter(k => fits(x, k, f) === true);
  const tagged = (x: T) => matchedBy(x).filter(k => ['specialisation', 'coachType', 'stage', 'placeType', 'subject'].includes(k)).length;
  let item: T;
  const news = o.taught ? left.filter(x => !o.taught!.includes(x.id)) : [];
  if (o.taught && !news.length) item = left[0];
  else if (o.first || o.taught) { if (o.taught) left = news; const best = Math.max(...left.map(tagged)); item = left.find(x => tagged(x) === best)!; } else {
    const fresh = left.filter(x => !seen(x) || days(seen(x), f.date) >= REPEAT_DAYS);
    if (!fresh.length) item = [...left].sort((a, b) => seen(a).localeCompare(seen(b)))[0]; // all seen lately: the one seen longest ago
    else {
      const score = (x: T) => (past.get(x.id)?.state === 'not_relevant' ? -100 : 0) + tagged(x) * 10;
      const best = Math.max(...fresh.map(score)), top = fresh.filter(x => score(x) === best); item = turnOf(twiceLiked(top, liked), f.coachId, f.date);
    }
  }
  const matched = matchedBy(item), say = (ks: PickFact[]) => ks.map(k => LABEL[k]).join(', ');
  const reason = [matched.length ? `Fits the ${say(matched)}` : 'Fits everyone', liked(item) ? 'the coach liked it before' : '', widened.length ? `nothing fits the ${say(widened)}` : '', missing.length ? `careful choice until the ${say(missing)} is known` : ''].filter(Boolean).join('; ');
  return { item, matched, widened, missing, liked: liked(item), reason };
}

/** One item of a course for this coach, today. */
export function pickItem<K extends keyof Lists>(pack: ExpertisePack, list: K, facts: CoachFacts, options: PickOptions = {}): Pick<Lists[K]> {
  const items = (pack[list] ?? []) as unknown as (Lists[K] & Item)[], f = { ...facts, subject: undefined, ageBand: served(pack, facts.ageBand) };
  if (!items.length) return none(`The ${pack.label} course has none of these yet`);
  // Outside movement an unknown age is a matter of fit: start with the youngest, and say that the age is missing.
  if (!pack.physical) { const aged = items.some(x => x.ageBands), small = f.ageBand || !aged ? [] : items.filter(x => x.ageBands?.includes(youngestOf(bandsOf(pack)))); return choose(small.length ? small : items, f, ['ageBand'], aged && !f.ageBand ? ['ageBand'] : [], options); }
  const bands = bandsOf(pack), needs = items.some(x => x.equipment);
  const missing = needs ? ([...(f.ageBand ? [] : ['ageBand']), ...(f.equipment?.length ? [] : ['equipment'])] as ('ageBand' | 'equipment')[]) : [];
  const held = stuck(pack, f, bands), allowed = items.filter(x => safe(pack, x, f, bands) && !waitsFor(pack, x, f.taught, f.level) && !held(x));
  // The same kit the gate counted: what the coach named, the floor and what every class of the subject has.
  const kit = f.equipment?.length ? kitOf(pack, f).has : undefined;
  return allowed.length ? choose(allowed, { ...f, equipment: kit }, ['ageBand', 'equipment', 'placeType'], missing, options) : none('Nothing here is safe for this age, equipment and place', missing);
}

/** The one gate for lesson, idea and month plan: the course with only what may be shown to this class. Give the result to the planner, the daily idea and the month screens, so they never disagree.
 *  A month plan stays only if each of its weeks still has a lesson and nothing was taken out of it; otherwise the month is made of the lessons that are left, under their own names. */
export function safeCourse(pack: ExpertisePack, facts: Partial<Omit<CoachFacts, 'coachId' | 'date'>>): ExpertisePack {
  const f = { coachId: '', date: '', ...facts, ageBand: served(pack, facts.ageBand) }, bands = bandsOf(pack), ageFits = (x: { ageBands: AgeBand[] }) => (f.ageBand ? x.ageBands.includes(f.ageBand) : !pack.physical || x.ageBands.includes(youngestOf(bands)));
  const off = stuck(pack, f, bands), sessionTemplates = pack.sessionTemplates.filter(t => (pack.physical ? safe(pack, t, f, bands) && !off(t) : ageFits(t))), ids = new Set(sessionTemplates.map(t => t.id));
  const activities = pack.activities.filter(a => (pack.physical ? safe(pack, a, f, bands) && !waitsFor(pack, a, f.taught, f.level) && !off(a) : ageFits(a)));
  // Lessons for other ages in the same week are not a loss: the plan names them for the bands it serves. A lesson held back for safety is.
  const held = new Set(pack.sessionTemplates.filter(t => ageFits(t) && !ids.has(t.id)).map(t => t.id));
  // A week that lost the lesson it is named after takes the name of the one that is left.
  const weekLeft = (w: ExpertisePack['roadmaps'][number]['weeks'][number]) => { const left = w.templateIds.filter(id => ids.has(id)); return left.length && left[0] !== w.templateIds[0] ? { ...w, theme: sessionTemplates.find(t => t.id === left[0])!.title, templateIds: left } : { ...w, templateIds: left }; };
  const roadmaps = pack.roadmaps.filter(r => ageFits(r)).map(r => ({ ...r, weeks: r.weeks.map(w => weekLeft(w)), whole: r.weeks.every(w => !w.templateIds.some(id => held.has(id)) && w.templateIds.some(id => ids.has(id))) }))
    .sort((a, b) => (f.ageBand ? a.ageBands.length - b.ageBands.length : 0)).filter(r => r.whole).map(({ whole: _w, ...r }) => r);
  if (!roadmaps.length && sessionTemplates.length) roadmaps.push({ id: 'safe-month', title: pack.roadmaps[0]?.title ?? pack.copy.roadmapTitle, ageBands: f.ageBand ? [f.ageBand] : bands,
    weeks: Array.from({ length: 4 }, (_, i) => { const n = sessionTemplates.length, t = sessionTemplates[n === 3 && i === 3 ? 1 : i % n]; /* three lessons: the month does not end as it began (QA-DEF-14010) */ return { theme: t.title, templateIds: [t.id] }; }) });
  return { ...pack, sessionTemplates, activities, roadmaps };
}
/** A saved plan that is opened, copied or reused: may this class still be shown it? Its lesson and every idea added to it must be in the course as it is for this class today, and so must the words of its
 *  steps, which the coach may have changed. A lesson the course no longer has is judged by its words and kit. The coach's own notes are not judged. false: show the lesson of the day instead. */
export function planFits(pack: ExpertisePack, plan: { pack: string; templateId: string; title: string; objective: string; stages: readonly { title: string; steps: readonly string[] }[]; materials: readonly string[] }, facts: Partial<Omit<CoachFacts, 'coachId' | 'date'>>): boolean {
  if (plan.pack !== pack.code) return false;
  const course = safeCourse(pack, facts), lesson = (t: SessionTemplate) => t.id === plan.templateId, its = pack.sessionTemplates.find(lesson);
  if (its && !course.sessionTemplates.some(lesson)) return false; if (!pack.physical) return true; if (its && waitsFor(pack, its, facts.taught, facts.level)) return false;
  if (pack.activities.some(a => plan.stages.some(s => s.steps.some(x => x.startsWith(`Try this: ${a.title} (`))) && !course.activities.some(c => c.id === a.id))) return false;
  const words = { id: plan.templateId, title: plan.title, objective: plan.objective, stages: plan.stages.map(s => ({ title: s.title, steps: s.steps })), equipment: [...plan.materials] };
  return safe(pack, words, { coachId: '', date: '', ...facts }, bandsOf(pack));
}
/** The next lesson of one class: the month plan in order from this week, first what the class has not had yet, then what it had longest ago. Never the same lesson twice in a row while another fits. */
export function pickLesson(pack: ExpertisePack, facts: CoachFacts): Pick<SessionTemplate> {
  const course = safeCourse(pack, facts), month = pickItem({ ...course, physical: false }, 'roadmaps', facts, { first: true }).item, week = Math.min(4, Math.max(1, Math.trunc(facts.week ?? 1)));
  const first = FIRST_LESSONS[pack.code]?.lessons ?? [];
  const planned = month ? [...month.weeks.slice(week - 1), ...month.weeks.slice(0, week - 1)].flatMap(w => w.templateIds) : [], place = (id: string) => { const i = planned.indexOf(id), n = first.indexOf(id); return n >= 0 ? n - first.length : i < 0 ? planned.length : i; };
  const last = (id: string) => (facts.taught ?? []).lastIndexOf(id), ordered = [...course.sessionTemplates].sort((a, b) => last(a.id) - last(b.id) || place(a.id) - place(b.id));
  return pickItem({ ...pack, sessionTemplates: ordered }, 'sessionTemplates', { ...facts, history: undefined }, { taught: facts.taught ?? [] });
}
/** One line for this type of coach. The next action is the first that fits; tips and ideas change by the day. */
export function pickCoachLine<K extends 'nextActions' | 'tips' | 'growthIdeas' | 'emptyStates'>(entry: CoachTypeEntry, list: K, facts: CoachFacts, options: PickOptions & { place?: string } = {}): Pick<CoachTypeEntry[K][number]> {
  const lines = (entry[list] as (CoachTypeLine & { place?: string })[]).filter(l => options.place === undefined || l.place === options.place);
  if (!lines.length) return none('This coach type has none of these yet');
  return choose(lines, facts, ['subject'], [], { first: list === 'nextActions' || list === 'emptyStates', ...options }) as Pick<CoachTypeEntry[K][number]>;
}
