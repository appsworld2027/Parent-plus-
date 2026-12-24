// What a class's course gives the feedback screens: the skills to tap and the words the empty fields offer. Pure.
import { getPack, type ExpertisePack } from '../../curriculum';
import type { Library } from '../../library';
import type { SessionPlan } from '../../teaching';
import type { Suggested } from './model';

const FOUR = ['drawing', 'phonetics', 'gymnastics', 'football'];
/** The five skills of a class's subject: V6's own for its four subjects, else the course's. A course that could not be fetched gives the general ones. */
export function skillsFor(course: string, pack: ExpertisePack | null, lib: Library): string[] {
  if (FOUR.includes(course)) return lib.text(`feedback.skills-${course}` as 'feedback.skills-drawing').split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
  return (pack ?? getPack('general')).observationDimensions.slice(0, 5).map(s => s[0].toUpperCase() + s.slice(1));
}
/** What the empty fields offer: the topic of that class's plan, and V6's idea for home. A plan's own title is a headline ("Listen. Discover. Say."), so the library has a plain topic for it; a plan without one offers nothing. */
export function suggestedFor(course: string, plan: Pick<SessionPlan, 'templateId'> | null, lib: Library): Suggested {
  return { topic: plan ? lib.text(`feedback.topic-${plan.templateId}` as 'feedback.topic-dr-shapes-characters') : '', home: FOUR.includes(course) ? lib.text(`feedback.home-${course}` as 'feedback.home-drawing') : '' };
}
