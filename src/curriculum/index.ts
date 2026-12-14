// Course & Curriculum Engine: public interface (docs/engineering/coach-v4plus/ARCHITECTURE.md section 16).
import { classifyWith } from './classify';
import { drawing } from './packs/drawing';
import { general } from './packs/general';
import { gymnastics } from './packs/gymnastics';
import { phonetics } from './packs/phonetics';
import { resolveFrom } from './resolve';
import type { CurriculumRequest, CurriculumResult } from './resolve';
import type { Classification, ExpertisePack, PackCode } from './types';

export type * from './types';
export { packGuardErrors, textGuardError } from './guards';
export { claimError, CLAIMS } from './claims'; // shared honest-copy claim list (L6)
export { normaliseText } from './classify';
export { fnv1a } from './hash';
export type { CurriculumInput, CurriculumRequest, CurriculumResult, CurriculumWeek } from './resolve';

// Order matters only for ties in classification (earlier wins).
export const PACKS: Record<PackCode, ExpertisePack> = { drawing, phonetics, gymnastics, general };
export const LAUNCH_PACKS: PackCode[] = ['drawing', 'phonetics', 'gymnastics'];

export function getPack(code: PackCode): ExpertisePack {
  return PACKS[code] ?? PACKS.general;
}
export function classifyExpertise(text: string): Classification {
  return classifyWith(Object.values(PACKS), text);
}
// W2.11: the founder's input/output contract; an unknown discipline resolves the general pack (same rule as getPack).
export function resolveCurriculum(req: CurriculumRequest): CurriculumResult {
  return resolveFrom(getPack(req.discipline), req);
}
