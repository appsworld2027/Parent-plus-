// One lesson plan as content: warm-up, main, practice and close in class order, with an easier and a harder version that
// stand in the practice stage, so a coach sees them on every screen that shows the steps.
import type { Activity, AgeBand, ExpertisePack, ItemTags, Level, SessionTemplate } from '../types';
import { stage, tag, template } from './build';
import { homeLines, tipLines, type HomeRow, type TipRow } from './words';

type Part = [title: string, ...steps: string[]];
export type LessonParts = { warm: Part; main: Part; practise: Part; close: Part; easier: string; harder: string };
export function lesson(
  id: string, title: string, objective: string, ageBands: AgeBand[], p: LessonParts,
  materials: string[], observe: string[], levels: Level[] = ['beginner'], equipment: string[] = [],
): SessionTemplate {
  const [w, m, x, c] = [p.warm, p.main, p.practise, p.close];
  return template({ id, title, objective, ageBands: [...ageBands], levels, equipment, materials, observe,
    stages: [stage('warmup', w[0], 1, ...w.slice(1)), stage('main', m[0], 3, ...m.slice(1)),
      stage('explore', x[0], 2, ...x.slice(1), `Easier: ${p.easier}`, `Harder: ${p.harder}`), stage('close', c[0], 1, ...c.slice(1))] });
}

/** Easier and harder versions for lesson plans written before `lesson()` existed. */
export const withVersions = (templates: SessionTemplate[], versions: Record<string, [easier: string, harder: string]>): SessionTemplate[] =>
  templates.map(t => versions[t.id] ? { ...t, stages: t.stages.map(s => s.kind === 'explore'
    ? { ...s, steps: [...s.steps, `Easier: ${versions[t.id][0]}`, `Harder: ${versions[t.id][1]}`] } : s) } : t);

/** What stands beside the lessons of a course. Fees, timings and places are the coach's own facts and never stand here. */
export type CourseExtras = {
  /** For each thing observed: two things seen going well, then one thing to work on next. */
  feedbackWords: Record<string, [well: string, well: string, next: string]>;
  parentQuestions: { q: string; a: string }[];
  tips: TipRow[];
  homeTasks: HomeRow[];
  growthIdeas: [title: string, text: string][];
  /** Specialisation label of the manifest → ids of the lessons, activities and month plans made for it. */
  specialisationsOf: Record<string, string[]>;
  /** Courses without movement (QA-DEF-13464): who watches, said in every lesson and idea that names no adult yet, and what each idea needs ("nothing needed" is an answer). A movement course writes both into
   *  every item by hand, because there they are matters of safety. An idea that is left out here stays blank, and check.ts refuses the course. */
  care?: { watches: string; kit: Record<string, string> };
  /** Item id → id in src/library/data/media.json. Only where the picture shows that very item. */
  pictures?: Record<string, string>;
};

const NAMES_ADULT = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;
/** What a lesson needs is what it lists as its materials. */
const watchedLesson = (t: SessionTemplate, watches: string): SessionTemplate => ({ ...t, equipment: t.equipment.length ? t.equipment : [...t.materials],
  stages: t.stages.some(s => s.steps.some(x => NAMES_ADULT.test(x))) ? t.stages : t.stages.map(s => (s.kind === 'main' ? { ...s, steps: [...s.steps, watches] } : s)) });
const watchedIdea = (a: Activity, { watches, kit }: NonNullable<CourseExtras['care']>): Activity => ({ ...a, supervised: true, equipment: a.equipment.length ? a.equipment : kit[a.id]?.split(', ') ?? [],
  preparation: [...a.preparation, ...a.steps].some(x => NAMES_ADULT.test(x)) ? a.preparation : [...a.preparation, watches] });

/** A course with its feedback words, parent questions, tips and growth ideas, and each item tagged. `id` is the course's id prefix. */
export function course(id: string, written: ExpertisePack, x: CourseExtras): ExpertisePack {
  const care = x.care, pack = care ? { ...written, sessionTemplates: written.sessionTemplates.map(t => watchedLesson(t, care.watches)), activities: written.activities.map(a => watchedIdea(a, care)) } : written;
  const tagged = <T extends { id: string; tags?: ItemTags }>(items: T[]): T[] => items.map(item => {
    const specialisations = Object.keys(x.specialisationsOf).filter(s => x.specialisationsOf[s].includes(item.id)), pictureId = x.pictures?.[item.id];
    return specialisations.length || pictureId ? tag(item, { ...(specialisations.length ? { specialisations } : {}), ...(pictureId ? { pictureId } : {}) }) : item;
  });
  const lines = (kind: string, list: [string, string][]) => list.map(([title, text], i) => ({ id: `${id}-${kind}-${i + 1}`, title, text }));
  return {
    ...pack, sessionTemplates: tagged(pack.sessionTemplates), activities: tagged(pack.activities), roadmaps: tagged(pack.roadmaps),
    feedbackWords: Object.entries(x.feedbackWords).map(([dimension, words], i) => ({ id: `${id}-words-${i + 1}`, dimension, words })),
    parentQuestions: lines('ask', x.parentQuestions.map(({ q, a }) => [q, a])), tips: tipLines(`${id}-tip`, x.tips), growthIdeas: lines('grow', x.growthIdeas), homeTasks: homeLines(`${id}-home`, x.homeTasks),
  };
}

export const ALL: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
export const YOUNG: AgeBand[] = ['3-5', '6-8'];
export const CHILD: AgeBand[] = ['3-5', '6-8', '9-12'];
export const MIDDLE: AgeBand[] = ['6-8', '9-12'];
export const SCHOOL: AgeBand[] = ['6-8', '9-12', '13+'];
export const OLDER: AgeBand[] = ['9-12', '13+'];
