// What a class's course gives the feedback screens and the student's page (06-CONTENT-LIBRARY.md section 9): the skills to tap, and the words the empty fields offer. Every one is the course's own;
// what changes them is today's lesson, the child's age, and what was noted or said lately. The coach edits and approves all of it (V6-R-24). Pure.
import { agesOfClass, BAND_MIN_AGE, gateActivity, type AgeBand, type ExpertisePack } from '../../curriculum';
import type { Library } from '../../library';
import type { SessionPlan } from '../../teaching';
import { offeredTo, type ClassFacts } from '../classes/picked';
import type { SeenFact, Suggested } from './model';

type Plan = Pick<SessionPlan, 'pack' | 'templateId' | 'observe'> | null;
/** One small thing to do at home, from the course (#833); a course without them offers none. */
type HomeTask = { text: string; ageBands: AgeBand[]; skills: string[] };
const PLACES = 5; // V6 draws five skills
const low = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase(), cap = (s: string) => s && s[0].toUpperCase() + s.slice(1), once = (list: string[]) => [...new Map(list.map(s => [low(s), s])).values()];

/** The class as it is for one child: their own age where it is known, else the class's. */
export const forChild = (f: ClassFacts, age: number | null | undefined): ClassFacts => ({ ...f, ageBand: (typeof age === 'number' ? agesOfClass({ studentAges: [age] }) : undefined) ?? f.ageBand });
/** What this course looks for in the lessons a child of this age may have. A course with no lesson for the age keeps its general areas. */
export function areasOf(pack: ExpertisePack, f: ClassFacts): string[] {
  const seen = new Set(offeredTo(pack, f).sessionTemplates.flatMap(t => t.observe).map(low)), fit = pack.observationDimensions.filter(d => seen.has(low(d)));
  return (fit.length ? fit : pack.observationDimensions).map(cap);
}
/** Every skill the course has a name for: its main areas, and what single lessons look for. */
export const knownSkills = (pack: ExpertisePack): string[] => once([...pack.observationDimensions, ...pack.sessionTemplates.flatMap(t => t.observe)]);

/** The skills to tap: what today's lesson looks for, then the course's areas for this age. For one child, what is not noted yet comes first and what was noted last comes last. `keep`: tapped already, so they stay on the screen. */
export function skillsFor(pack: ExpertisePack, f: ClassFacts, { plan, noted = [], keep = [] }: { plan: Plan; noted?: Pick<SeenFact, 'skills' | 'at'>[]; keep?: string[] }): string[] {
  const last = new Map<string, string>(); for (const n of noted) for (const s of n.skills) if ((last.get(low(s)) ?? '') < n.at) last.set(low(s), n.at);
  const byNoted = (list: string[]) => [...list].sort((a, b) => (last.get(low(a)) ?? '').localeCompare(last.get(low(b)) ?? ''));
  const lesson = once(plan?.pack === pack.code ? plan.observe : []).slice(0, PLACES), more = byNoted(areasOf(pack, f)), other = offeredTo(pack, f).sessionTemplates.flatMap(t => t.observe);
  const shown = byNoted(once([...lesson, ...more.filter(s => !lesson.some(l => low(l) === low(s))), ...other]).slice(0, PLACES)).map(cap);
  return [...shown, ...keep.filter(k => !shown.some(s => low(s) === low(k)))];
}

/** What the empty fields offer. `tapped`: the skills the coach chose, the last one last. `said`: the messages this child, or this group, got lately; nothing in them is offered again at once. */
export function suggestedFor({ pack, facts: f, plan, lib, tapped, said, child = false }: { pack: ExpertisePack; facts: ClassFacts; plan: Plan; lib: Library; tapped: string[]; said: string[]; child?: boolean }): Suggested {
  const before = said.map(low), fresh = (s: string) => !before.some(b => b.includes(low(s))), mine = plan?.pack === pack.code ? plan : null;
  const kit = [...(f.equipment ?? []), ...(pack.basicKit ?? [])].filter(e => !f.lacks?.some(l => low(l) === low(e)));
  // The same gate as for lessons: a sentence about a skill that is not for this age, or needs kit nobody named, is not offered.
  const allowed = (s: string) => !pack.physical || gateActivity(pack.code, s, { specialisation: f.specialisation ?? 'all', ...(f.ageBand ? { youngestAge: BAND_MIN_AGE[f.ageBand], equipment: kit } : {}) }).allowed;
  const wordsFor = (skill: string) => (pack.feedbackWords ?? []).filter(w => low(w.dimension) === low(skill) && (!w.tags?.specialisations?.length || w.tags.specialisations.some(s => low(s) === low(f.specialisation ?? '')))).flatMap(w => w.words).filter(allowed);
  const nextOf = (skills: string[]) => skills.flatMap(wordsFor).filter(w => /^next:/i.test(w)).map(w => cap(w.replace(/^next:\s*/i, ''))).find(fresh) ?? '', latest = [...tapped].reverse();
  // Only what the lesson of this class looks for. No lesson known, no topic (QA-DEF-13600).
  const [a = '', b = ''] = mine?.observe ?? [], topic = cap(b && !/\band\b/.test(`${a} ${b}`) ? lib.text('feedback.two-things', { one: a, two: b }) : a), practise = topic && lib.text('feedback.practise-topic', { topic: topic.toLowerCase() });
  const tasks = (pack as { homeTasks?: HomeTask[] }).homeTasks ?? [], bands = offeredTo(pack, f).sessionTemplates.flatMap(t => t.ageBands), age = f.ageBand ?? (['3-5', '6-8', '9-12', '13+'] as const).find(x => bands.includes(x)), skill = latest[0] ? [latest[0]] : mine?.observe ?? [];
  const home = skill.flatMap(k => tasks.filter(x => !!age && x.ageBands.includes(age) && x.skills.some(o => low(o) === low(k)))).map(x => x.text).filter(allowed).find(fresh) ?? '';
  // Nobody watches at home unless it is said: what a small child does, and any movement for a child under 9, names an adult (QA-DEF-13431).
  const withAdult = !!home && (age === '3-5' || (pack.physical && age === '6-8')) && !/\badults?\b|\bgrown-?ups?\b/i.test(home);
  return { topic, home: withAdult ? lib.text('feedback.home-adult', { home }) : home, next: nextOf(latest) || (practise && !fresh(practise) ? nextOf(mine?.observe ?? []) : ''),
    // About one child only, and only a hint: it says something was seen, so the coach writes it or it is not there (V6-R-27).
    milestone: child ? latest.flatMap(wordsFor).filter(w => !/^next:/i.test(w)).find(fresh) ?? '' : '' };
}
