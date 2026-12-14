// W2.11: the Course & Curriculum Engine's input/output contract (MODULE-CONTRACTS.md section 2, module 10).
// Pure: same request → same result; never reads IO, the clock or randomness; returns copies, never pack references.
import type { AgeBand, ExpertisePack, Level, PackCode, Roadmap } from './types';

export type CurriculumInput = 'ageBand' | 'level' | 'minutes' | 'perWeek';
export type CurriculumRequest = { discipline: PackCode; specialisation?: string; ageBand?: AgeBand; level?: Level; minutes?: number; perWeek?: number };
export type CurriculumWeek = { week: number; theme: string; templateIds: string[] };
export type CurriculumResult = {
  pack: PackCode;
  // The pack version this result was built from. An approved assignment (teaching path, approved plan) stores it as
  // curriculum_version and keeps it until the coach accepts an update (CurriculumUpdateAccepted); storage is W2.7.
  curriculumVersion: number;
  variantId: string;
  title: string;
  objectives: string[];          // learning objectives of the templates in the sequence, first use order, no repeats
  progression: string[];         // skill progression, easy to hard (the weekly themes in order)
  sequence: CurriculumWeek[];    // recommended sequence (the chosen roadmap variant)
  vocabulary: string[];          // observation dimensions (14.01)
  programme: string;             // programme description text; public only after coach approval (module 21)
  missing: CurriculumInput[];    // what would refine it; never forces a form
};

const INPUTS: CurriculumInput[] = ['ageBand', 'level', 'minutes', 'perWeek'];
const given = (v: unknown) => v !== undefined && v !== null && !(typeof v === 'number' && !(v > 0));

// Same rule as src/teaching/roadmap.ts chooseVariant (13.06), kept here because curriculum imports no V4+ module (rule 3).
function variantFor(pack: ExpertisePack, ageBand?: AgeBand, level?: Level): Roadmap {
  const fits = pack.roadmaps.filter(r => (!ageBand || r.ageBands.includes(ageBand)) && (!level || !r.levels || r.levels.includes(level)));
  const score = (r: Roadmap) => (level && r.levels?.includes(level) ? 2 : 0) + (ageBand && r.ageBands.length === 1 ? 1 : 0);
  return [...(fits.length ? fits : pack.roadmaps)].sort((a, b) => score(b) - score(a))[0];
}

export function resolveFrom(pack: ExpertisePack, req: CurriculumRequest): CurriculumResult {
  const variant = variantFor(pack, req.ageBand, req.level);
  const byId = new Map(pack.sessionTemplates.map(t => [t.id, t]));
  // QA P137 M2: when the chosen variant serves the requested age band, keep only templates offered to that band
  // (the loader guarantees every week has one). A month plan never lists a session meant for older children.
  const band = req.ageBand && variant.ageBands.includes(req.ageBand) ? req.ageBand : undefined;
  const fits = (id: string) => !band || !!byId.get(id)?.ageBands.includes(band);
  const sequence = variant.weeks.map((w, i) => ({ week: i + 1, theme: w.theme, templateIds: w.templateIds.filter(fits) }));
  const objectives = [...new Set(sequence.flatMap(s => s.templateIds.map(id => byId.get(id)?.objective).filter((o): o is string => !!o)))];
  const rhythm = given(req.minutes) && given(req.perWeek) ? ` Classes of ${req.minutes} minutes, ${req.perWeek} ${req.perWeek === 1 ? 'time' : 'times'} a week.` : '';
  return {
    pack: pack.code, curriculumVersion: pack.version, variantId: variant.id, title: variant.title,
    objectives, progression: sequence.map(s => s.theme), sequence,
    vocabulary: [...pack.observationDimensions],
    programme: `${variant.title}: ${pack.faqDefaults.learn}${rhythm}`,
    missing: INPUTS.filter(k => !given(req[k])),
  };
}
