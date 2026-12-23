// The picker (06-CONTENT-LIBRARY.md section 9, rules 2 to 4): which item of a course, or of a coach type, fits this coach, and why. Plain rules: the same facts give the same answer, without a
// connection, and nothing is learned except from what the coach saved or put aside (V6-R-38). It never asks: a fact that is missing widens the choice. In a movement subject age, equipment and
// supervision are different: they are never relaxed, and a missing one means safe content only (packs/safety.ts holds the rules). Pure: no clock, no randomness; the date is passed in.
import { fnv1a } from './hash';
import { gateActivity, withinSafePre } from './packs/safety';
import type { Activity, AgeBand, CoachTypeEntry, CoachTypeId, CoachTypeLine, ExpertisePack, ItemTags, JourneyStage, Level, PackCode, PlaceType, SessionTemplate } from './types';

/** The coach's past with one item: the shape src/teaching keeps. `times` is how often it was put aside; unknown counts as "do not offer again". */
export type PastIdea = { id: string; state: string; date: string; savedOn?: string; times?: number };
export type CoachFacts = {
  /** Only turns the daily choice, so two coaches need not see the same idea. */ coachId: string; /** YYYY-MM-DD */ date: string;
  /** The coach's subject; for coach-type lines about one course. */ subject?: PackCode;
  specialisation?: string; ageBand?: AgeBand; level?: Level; /** Class length, or the most an idea may take. */ minutes?: number;
  placeType?: PlaceType; equipment?: readonly string[]; coachType?: CoachTypeId; stage?: JourneyStage; history?: readonly PastIdea[];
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
export type PickOptions = { /** Choose the first that fits instead of a different one each day. */ first?: boolean; /** Ids to leave out, such as lessons used recently. */ skip?: readonly string[] };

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
    case 'equipment': { if (!x.equipment?.length) return undefined; const have = new Set([...f.equipment!].map(low)); return x.equipment.every(e => have.has(low(e))); }
  }
}
/** May this be shown to this class at all? Movement subjects only; every unknown counts as the careful answer. */
function safe(pack: ExpertisePack, x: Item, f: CoachFacts, bands: AgeBand[]): boolean {
  const kit = f.equipment?.length ? new Set(f.equipment.map(low)) : null, known = !!f.ageBand && !!kit;
  if (x.ageBands && !(f.ageBand ? x.ageBands.includes(f.ageBand) : bands.every(b => x.ageBands!.includes(b)))) return false;
  if ('supervised' in x && x.supervised !== true) return false;
  if (f.placeType && fits(x, 'placeType', f) === false) return false;
  if (!x.equipment) return true; // a month plan, a tip: no exercise of its own
  if (kit && !x.equipment.every(e => kit.has(low(e)))) return false;
  if (!known && !withinSafePre(x.equipment)) return false;
  // Skills need their age and kit; until both are known the rules of every specialisation apply (as before the gate in packs/safety.ts).
  return gateActivity(pack.code, wordsOf(x), { specialisation: known ? f.specialisation : 'all', ...(known ? { youngestAge: YOUNGEST[f.ageBand!], equipment: x.equipment } : {}) }).allowed;
}
const none = <T>(reason: string, missing: Pick<T>['missing'] = []): Pick<T> => ({ item: null, matched: [], widened: [], missing, liked: false, reason });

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
  if (o.first) { const best = Math.max(...left.map(tagged)); item = left.find(x => tagged(x) === best)!; } else {
    const fresh = left.filter(x => !seen(x) || days(seen(x), f.date) >= REPEAT_DAYS);
    if (!fresh.length) item = [...left].sort((a, b) => seen(a).localeCompare(seen(b)))[0]; // all seen lately: the one seen longest ago
    else {
      const score = (x: T) => { const h = past.get(x.id); return (h?.state === 'not_relevant' ? -100 : 0) + tagged(x) * 10 + (h?.state === 'useful' ? 3 : 0) + (liked(x) && (h!.state === 'saved' || h!.savedOn) ? 2 : 0); };
      const best = Math.max(...fresh.map(score)), top = fresh.filter(x => score(x) === best); item = top[fnv1a(f.coachId + f.date) % top.length];
    }
  }
  const matched = matchedBy(item), say = (ks: PickFact[]) => ks.map(k => LABEL[k]).join(', ');
  const reason = [matched.length ? `Fits the ${say(matched)}` : 'Fits everyone', liked(item) ? 'the coach liked it before' : '', widened.length ? `nothing fits the ${say(widened)}` : '', missing.length ? `safe content only until the ${say(missing)} is known` : ''].filter(Boolean).join('; ');
  return { item, matched, widened, missing, liked: liked(item), reason };
}

/** One item of a course for this coach, today. */
export function pickItem<K extends keyof Lists>(pack: ExpertisePack, list: K, facts: CoachFacts, options: PickOptions = {}): Pick<Lists[K]> {
  const items = (pack[list] ?? []) as unknown as (Lists[K] & Item)[], f = { ...facts, subject: undefined };
  if (!items.length) return none(`The ${pack.label} course has none of these yet`);
  if (!pack.physical) return choose(items, f, ['ageBand'], [], options);
  const bands = [...new Set([...pack.sessionTemplates, ...pack.activities].flatMap(x => x.ageBands))], needs = items.some(x => x.equipment);
  const missing = needs ? ([...(f.ageBand ? [] : ['ageBand']), ...(f.equipment?.length ? [] : ['equipment'])] as ('ageBand' | 'equipment')[]) : [];
  const allowed = items.filter(x => safe(pack, x, f, bands));
  return allowed.length ? choose(allowed, f, ['ageBand', 'equipment', 'placeType'], missing, options) : none('Nothing here is safe for this age, equipment and place', missing);
}
/** One line for this type of coach. The next action is the first that fits; tips and ideas change by the day. */
export function pickCoachLine<K extends 'nextActions' | 'tips' | 'growthIdeas' | 'emptyStates'>(entry: CoachTypeEntry, list: K, facts: CoachFacts, options: PickOptions & { place?: string } = {}): Pick<CoachTypeEntry[K][number]> {
  const lines = (entry[list] as (CoachTypeLine & { place?: string })[]).filter(l => options.place === undefined || l.place === options.place);
  if (!lines.length) return none('This coach type has none of these yet');
  return choose(lines, facts, ['subject'], [], { first: list === 'nextActions' || list === 'emptyStates', ...options }) as Pick<CoachTypeEntry[K][number]>;
}
