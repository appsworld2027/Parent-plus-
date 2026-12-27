// "Try at home" lines and tips of a course (P298, 06-CONTENT-LIBRARY.md section 9): how they are written down, and the stricter safety rule for what a child does at home.
import type { AgeBand, CoachTypeId, CourseLine, ExpertisePack, HomeTask, JourneyStage } from '../types';
import { BAND_MIN_AGE, gateActivity } from './safety';

/** When a tip helps, in the 12 stages of 01-PRODUCT-SPEC section 3. new: nothing planned yet. first: classes stand, the first ones are about to start. steady: teaching, or back after a break. */
export const TIP_STAGES = { new: [1, 2, 4], first: [3, 5, 6], steady: [7, 8, 9, 10, 11, 12] } as const satisfies Record<string, readonly JourneyStage[]>;
/** No stage says that a coach is growing; the coach types that teach many groups do. Such a tip has no stage tag, so it takes turns with the steady ones instead of pushing them out. */
export const GROWING: readonly CoachTypeId[] = ['multi_batch', 'full_time', 'academy_owner', 'academy_admin', 'multi_location'];
type Moment = keyof typeof TIP_STAGES;
export type When = Moment | 'new first' | 'first steady' | 'new first steady' | 'growing';
export type TipRow = [title: string, text: string, when: When];
/** Ids follow the order, and coaches save them: add new tips at the end. */
export const tipLines = (prefix: string, rows: TipRow[]): CourseLine[] => rows.map(([title, text, when], i) => ({ id: `${prefix}-${i + 1}`, title, text,
  tags: when === 'growing' ? { coachTypes: [...GROWING] } : { stages: (when.split(' ') as Moment[]).flatMap(m => TIP_STAGES[m] as readonly JourneyStage[]).sort((a, b) => a - b) } }));

/** ['3-5 6-8', 'line control, focus', 'Draw …'] : ages, the things this course observes, the line a parent reads. */
export type HomeRow = [ages: string, skills: string, text: string];
export const homeLines = (prefix: string, rows: HomeRow[]): HomeTask[] => rows.map(([ages, skills, text], i) => ({ id: `${prefix}-${i + 1}`, text, ageBands: ages.split(' ') as AgeBand[], skills: skills.split(', ') }));

// At home there is no coach, no mats and no trained adult, so much that is fine in class is refused here. A net, like danger.ts: a person reads every line as well.
// These rules are only here, not in the database: the database reads the lines with the rules of danger.ts, and the phone and the load script check them with these too.
const NEVER_AT_HOME: readonly [RegExp, string][] = [
  [/\bladders?\b|\bclimb|\bstair|\bbalcon|\bterrace\b|\broof|\b(?:on|onto|from|off) (?:the |a |your )?(?:sofa|bed|table|wall|bench)\b/i, 'heights'],
  [/\bbath|\bbuckets?\b|\btubs?\b|\bpools?\b|\bponds?\b|\brivers?\b|\blakes?\b|\bsea\b/i, 'water'],
  [/\bstoves?\b|\bovens?\b|\bcandles?\b|\bflames?\b|\bfire\b|\bmatches\b|\birons?\b|\bkettles?\b|\bboil|\bhot\b|\bplugs?\b|\bsockets?\b/i, 'heat or electricity'],
  [/\bscissors\b|\bneedles?\b|\bpins?\b|\bkni(?:fe|ves)\b|\bblades?\b|\bcutters?\b|\bhammers?\b|\bnails?\b|\bstapler?s?\b|\bdrills?\b/i, 'sharp tools'],
  [/\bbeads?\b|\bbuttons?\b|\bcoins?\b|\bbeans\b|\bmarbles?\b|\bmagnets?\b|\bballoons?\b/i, 'small things to swallow'],
  [/\broads?\b|\bstreets?\b|\btraffic\b|\balone\b|\b(?:hold|holding) your breath/i, 'traffic, being alone or breath holding'],
];
const NEVER_MOVES = /\bjump|\bhop(?:s|ping)?\b|\bleap|\brolls?\b(?! (?:a|the) )|\bland(?:s|ing|ings)?\b|hand-?stand|head-?stand|cart-?wheel|somersault|\bbridges?\b|\bsplits?\b|back-?bend|\bpunch|\bkick(?:s|ing)? (?:at|to|with)|\bstrik|\bfight|\bspar|\bskat(?:e|es|ing)\b|\bwheels\b|\bswim|\brun(?:s|ning)?\b|\brac(?:e|es|ing)\b|\blift (?:some|your (?:brother|sister|friend))/i;
const words = (v: unknown): v is string => typeof v === 'string' && !!v.trim(), known = (v: unknown, list: readonly string[]) => Array.isArray(v) && v.length > 0 && v.every(x => list.includes(x as string));
/** Shape and safety of the lines for home. Never throws; empty = fit. */
export function homeTaskErrors(pack: ExpertisePack): string[] {
  const tasks: unknown = pack.homeTasks; if (tasks === undefined) return []; if (!Array.isArray(tasks)) return ['homeTasks must be a list'];
  const ids = new Set<unknown>();
  return tasks.flatMap((t: Partial<HomeTask> | null, i) => {
    const at = `homeTasks[${i}]`; if (!t || typeof t !== 'object') return [`${at} must be an object`];
    const errors: string[] = []; if (!words(t.id) || !/^[a-z0-9][a-z0-9-]{1,59}$/.test(t.id) || ids.has(t.id)) errors.push(`${at} needs an id of its own`); ids.add(t.id);
    if (!known(t.ageBands, Object.keys(BAND_MIN_AGE))) errors.push(`${at} needs a known age band`);
    if (!known(t.skills, pack.observationDimensions)) errors.push(`${at} needs a skill this course observes`);
    if (!words(t.text)) errors.push(`${at} needs a text`);
    if (errors.length) return errors;
    for (const [match, what] of NEVER_AT_HOME) if (match.test(t.text!)) errors.push(`${at} ${what}: not at home: "${t.text}"`);
    if (pack.physical) {
      if (NEVER_MOVES.test(t.text!)) errors.push(`${at} this movement waits for class: "${t.text}"`);
      // The rules of the sport and of all its specialisations, for the youngest child who may read it, with no kit at all.
      const gate = gateActivity(pack.code, t.text!, { specialisation: 'all', youngestAge: Math.min(...t.ageBands!.map(b => BAND_MIN_AGE[b])), equipment: [] }); if (!gate.allowed) errors.push(`${at} ${gate.reason}`);
    }
    return errors;
  });
}
