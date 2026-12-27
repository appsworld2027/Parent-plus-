// Course & Curriculum Engine: public interface (docs/engineering/coach-v4plus/ARCHITECTURE.md section 16).
import { peekPack } from './loader';
import { drawing } from './packs/drawing';
import { general } from './packs/general';
import { gymnastics } from './packs/gymnastics';
import { PACK_MANIFESTS } from './packs/manifests';
import { phonetics } from './packs/phonetics';
import { resolveFrom } from './resolve';
import type { CurriculumRequest, CurriculumResult } from './resolve';
import type { ExpertisePack, PackCode } from './types';

export { coachTypeErrors, courseErrors, ITEM_LISTS, tagErrors } from './check';
export { parseCourse } from './fit';
export * from './lessons';

// The packs in the first bundle (D-V4P-L7-05): the launch packs and the fallback. The nine later packs load lazily (loadPack).
export type BundledPackCode = 'drawing' | 'phonetics' | 'gymnastics' | 'general';
export const PACKS: Record<BundledPackCode, ExpertisePack> = { drawing, phonetics, gymnastics, general };
export const LAUNCH_PACKS: Exclude<BundledPackCode, 'general'>[] = (['drawing', 'phonetics', 'gymnastics'] as const).filter(c => !(PACK_MANIFESTS[c] as { held?: string }).held);

// Synchronous: the course loaded this session (await loadPack(code) first; it may be a newer published copy), else a bundled pack, else general.
export function getPack(code: PackCode): ExpertisePack {
  return peekPack(code) ?? (PACK_MANIFESTS[code]?.held ? undefined : (PACKS as Partial<Record<PackCode, ExpertisePack>>)[code]) ?? peekPack('general') ?? general;
}
// W2.11: the founder's input/output contract; an unknown discipline resolves the general pack (same rule as getPack).
export function resolveCurriculum(req: CurriculumRequest): CurriculumResult {
  return resolveFrom(getPack(req.discipline), req);
}
