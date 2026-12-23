// How the sport and movement courses are written (P289, 06-CONTENT-LIBRARY section 9): every lesson and activity must say its space
// and surface and when the coach stops, so the constructors ask for both. Content helpers only.
import type { Activity, AgeBand, ItemTags, Level, PlaceType, SessionTemplate } from '../types';
import { activity, stage, template } from './build';

export type Care = { space: string; stop: string; place: PlaceType[]; spec?: string[]; pic?: string; /** A sitting talk or a resting game: no warm-up, no walking at the end. */ quiet?: boolean };
export type Fit = Care & { ages: AgeBand[]; kit: string[]; levels?: Level[] };
type StageText = [title: string, ...steps: string[]];

const tags = (c: Care, was?: ItemTags): ItemTags => ({ ...was, placeTypes: c.place, ...(c.spec ? { specialisations: c.spec } : {}), ...(c.pic ? { pictureId: c.pic } : {}) });

export const CARD_PREPARATION = 95; // letters V6's Try this card shows under the title
const WATCH = 'Coach stays close and watches every child throughout.'; // build.ts adds it to preparation; the stop rule below says it better
/** Adds space, warm-up, stop rule and tags to an activity. They are steps, not preparation: V6's Try this card cuts long preparation, never a step. */
export const careActivity = (a: Activity, c: Care): Activity => {
  const prep = a.preparation.filter(p => p !== WATCH), short: string[] = [], rest: string[] = [];
  for (const p of prep) (rest.length || [...short, p].join(' ').length > CARD_PREPARATION ? rest : short).push(p); // what does not fit the card opens the steps
  return { ...a, tags: tags(c, a.tags), preparation: short, steps: [`Space: ${c.space}. ${c.quiet ? 'Check it before everyone settles.' : 'Check it first, then warm up.'}`, ...rest, ...a.steps, `Coach stays close and stops if ${c.stop}.`,
    c.place.includes('pool') ? 'Everyone climbs out by the steps and is counted.' : c.quiet ? 'Sit quietly for a moment, then have some water.' : 'End with easy walking and water.'] };
};

/** Adds space, stop rule and tags to a lesson plan. */
export const careLesson = (t: SessionTemplate, c: Care): SessionTemplate => ({ ...t, tags: tags(c, t.tags),
  stages: t.stages.map(s => s.kind === 'warmup' ? { ...s, steps: [`Space: ${c.space}.`, ...s.steps] } : s.kind === 'main' ? { ...s, steps: [...s.steps, `Coach watches closely and stops if ${c.stop}.`, 'Water break after this part, and every 20 minutes in a longer class.'] } : s) });

const FLOOR = 'open floor space';
export function lesson(id: string, title: string, objective: string, f: Fit & { observe: string[] }, warm: StageText, main: StageText, explore: StageText, close: StageText): SessionTemplate {
  const things = f.kit.filter(k => k !== FLOOR);
  return careLesson(template({ id, title, objective, ageBands: f.ages, equipment: f.kit, materials: things.length ? things : [FLOOR], observe: f.observe, ...(f.levels ? { levels: f.levels } : {}),
    stages: [stage('warmup', warm[0], 1, ...warm.slice(1)), stage('main', main[0], 3, ...main.slice(1)), stage('explore', explore[0], 2, ...explore.slice(1)), stage('close', close[0], 1, ...close.slice(1))] }), f);
}

export function game(id: string, title: string, minutes: number, objective: string, f: Fit, setup: string[], steps: string[], easier: string, harder: string): Activity {
  return careActivity({ ...activity(id, title, minutes, objective, setup, steps, easier, harder, f.ages, f.kit, true), ...(f.levels ? { levels: f.levels } : {}) }, f);
}

/** [id, title, text] rows → course lines; [dimension, ...words] rows → feedback words. */
export const lines = (prefix: string, rows: [string, string][]) => rows.map(([title, text], i) => ({ id: `${prefix}-${i + 1}`, title, text }));
export const feedback = (prefix: string, rows: [string, ...string[]][]) => rows.map(([dimension, ...words], i) => ({ id: `${prefix}-fw-${i + 1}`, dimension, words }));
export const REVIEW = { reviewer: 'AI-drafted, safety rules applied; needs qualified human coach review before G+1', date: '2026-12-23', safetyChecked: true, reviewRequired: true };
