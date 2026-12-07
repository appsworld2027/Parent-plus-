// V7 subject skill checklists and home ideas (S-28, W5-T1/T3). Data, not code: add a subject by adding an entry.
// A home idea exists only for a skill the coach has ticked. Rule-based; no AI call. The coach approves what a parent sees.
export type SkillDef = { skill: string; idea: string };
export const SKILL_TEMPLATES: Record<string, Record<string, SkillDef[]>> = {
  clay: { 'Making friends with clay': [{ skill: 'Rolls a coil', idea: 'Roll playdough snakes together and make a spiral.' }, { skill: 'Pinches a pot', idea: 'Pinch a small bowl from playdough and fill it with beads.' }], 'Shaping with a plan': [{ skill: 'Joins two pieces', idea: 'Join two playdough balls with a little water and see if they stay.' }, { skill: 'Glazes a piece', idea: 'Paint a dry clay or paper piece with two colours and talk about the mix.' }] },
  phonics: { 'Sounds': [{ skill: 'Says letter sounds', idea: 'Point to letters on a cereal box and say each sound.' }, { skill: 'Blends two sounds', idea: 'Say a short word slowly, then fast: c-a-t, cat.' }], 'Reading': [{ skill: 'Reads a short word', idea: 'Read one short word from a picture book together each evening.' }] },
  art: { 'Colour and line': [{ skill: 'Mixes two colours', idea: 'Mix two paints and name the new colour.' }, { skill: 'Draws with a steady line', idea: 'Trace a path from home to the park on paper.' }] },
  craft: { 'Hands at work': [{ skill: 'Cuts along a line', idea: 'Cut a wavy line from old paper with child-safe scissors.' }, { skill: 'Folds paper', idea: 'Fold a sheet in half, then in half again, and open it up.' }] },
  dance: { 'Finding the beat': [{ skill: 'Claps with the music', idea: 'Clap along to one favourite song.' }, { skill: 'Joins a short sequence', idea: 'Show a three-step move at home and ask a family member to join.' }] },
};
export const MAX_IDEAS = 3;
export const skillsForSubject = (subject: string): Record<string, string[]> => Object.fromEntries(Object.entries(SKILL_TEMPLATES[subject] ?? {}).map(([lv, d]) => [lv, d.map(x => x.skill)]));
const ALL = new Map<string, SkillDef>(Object.values(SKILL_TEMPLATES).flatMap(t => Object.values(t).flat()).map(d => [d.skill, d]));
export type TickEvent = { skill: string; on: boolean; at: string };
/** Append a tick or untick. History is never rewritten; an unknown skill changes nothing. */
export const tickSkill = (h: TickEvent[], skill: string, on: boolean, at: string): TickEvent[] => ALL.has(skill) ? [...h, { skill, on, at }] : h;
export function tickedSkills(h: TickEvent[]): string[] { const now = new Map<string, boolean>(); for (const e of h) now.set(e.skill, e.on); return [...now].filter(([, on]) => on).map(([s]) => s); }
/** Home ideas for ticked skills only, at most MAX_IDEAS; empty when nothing is ticked. */
export const homeIdeas = (ticked: string[]): string[] => [...new Set(ticked)].map(s => ALL.get(s)?.idea).filter((x): x is string => !!x).slice(0, MAX_IDEAS);
