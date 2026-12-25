// The questions the checks ask of the app's one choice of lesson, idea and month, for a coach of one subject whose class says nothing more: no ages, no kit, its course from this very week.
import { getPack, loadPack, type Activity, type AgeBand, type ExpertisePack, type PackCode, type PastIdea } from '../../src/curriculum';
import type { Library } from '../../src/library';
import type { SessionPlan } from '../../src/teaching';
import { fourWeeks as month } from '../../src/v6/classes/month';
import { classFacts, ideaOf as idea, moreIdeas, noClass, planOf, type ClassFacts, type FactRows } from '../../src/v6/classes/picked';
import { skillsFor as skills, suggestedFor as suggested } from '../../src/v6/students/taught';
import { peek } from '../../src/v6/today/teach';

type Session = { id: string; batch_id: string; starts_at: string; ends_at: string };
const none = (pack: ExpertisePack): ClassFacts => ({ course: pack.code, week: 0, slot: 0 });
/** Only its name is known about the class. */
export const suggestedPlan = (pack: ExpertisePack, c: { name?: string; session: Session }): SessionPlan | null =>
  planOf(pack, { ...classFacts({ timezone: 'Asia/Kolkata', batches: [{ id: c.session.batch_id, name: c.name ?? '' }], students: [], enrolments: [], sessions: [c.session], started: { [c.session.batch_id]: c.session.starts_at } }, [pack.code], c.session) }, c.session);
export const ideaOf = (pack: ExpertisePack, coachId: string, date: string, history: readonly PastIdea[]): Activity | null => idea(pack, none(pack), coachId, date, history);
export const fourWeeks = (pack: ExpertisePack, ageBand?: AgeBand) => month(pack, { ageBand });
export const planFor = (subject: string, session: Session) => { const plan = planOf(getPack(noClass([subject]).course as PackCode), noClass([subject]), session); return plan && { title: plan.title, stage: { title: peek(plan) } }; };
export const ideaFor = (subject: string, coachId: string, date: string, history: readonly PastIdea[] = []): string | null => ideaOf(getPack(noClass([subject]).course as PackCode), coachId, date, history)?.title ?? null;
export const skillsFor = (coach: { subject: string }, lib: Library) => { const { course } = noClass([coach.subject]); return skills(getPack(course as PackCode), noClass([coach.subject]), { plan: null }); };
export const suggestedFor = (coach: { subject: string }, lib: Library, session: Session | null) => { const f = noClass([coach.subject]), pack = getPack(f.course as PackCode); return suggested({ pack, facts: f, plan: session && planOf(pack, f, session), lib, tapped: [], said: [] }); };
/** The lesson and idea the app shows in one of a fixture's classes, from the same rows it reads. */
export async function shownIn(rows: FactRows, subject: string, session: Session, coachId: string, now: Date) {
  const f = classFacts(rows, [subject], session), pack = await loadPack(f.course), date = now.toISOString().slice(0, 10), day = idea(pack, f, coachId, date, []); return { pack, facts: f, plan: planOf(pack, f, session), idea: day, more: moreIdeas(pack, f, coachId, date, [], day), /** The cards once this one was saved today. */ after: (id: string) => moreIdeas(pack, f, coachId, date, [{ id, state: 'saved', date, savedOn: date }], day), month: month(pack, f) };
}
