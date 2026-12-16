// Course & Curriculum Engine: public interface (docs/engineering/coach-v4plus/ARCHITECTURE.md section 16).
import { classifyWith } from './classify';
import { drawing } from './packs/drawing';
import { general } from './packs/general';
import { gymnastics } from './packs/gymnastics';
import { phonetics } from './packs/phonetics';
import { PACK_MANIFESTS } from './packs/manifests';
import { peekPack } from './loader';
import { resolveFrom } from './resolve';
import { packReleaseState } from './signoff';
import type { ReleaseOptions } from './signoff';
import type { CurriculumRequest, CurriculumResult } from './resolve';
import type { Classification, ExpertisePack, PackCode } from './types';

export type * from './types';
export { packGuardErrors, textGuardError } from './guards';
export { claimError, CLAIMS } from './claims'; // shared honest-copy claim list (L6)
export { normaliseText } from './classify';
export { fnv1a } from './hash';
export type { CurriculumInput, CurriculumRequest, CurriculumResult, CurriculumWeek } from './resolve';
// W5 (lane L7): lazy packs, the physical safety gate and the fixed pre-gate kit. Consumers use these, never local copies.
export { ALL_PACK_CODES, LATER_PACK_CODES, PACK_LOADERS, PACK_MANIFESTS } from './registry';
export type { LaterPackCode, PackLoader, PackManifest } from './registry';
export { COACH_SIGNOFFS, packReleaseState, REAL_FAMILIES_ENABLED, validSignOff } from './signoff';
export type { CoachSignOff, ReleaseOptions, ReleaseState, SignOffs } from './signoff';
export { createPackCache, loadPack, loadPackResult, peekPack } from './loader';
export type { FallBack, LoadResult } from './loader';
export { BAND_MIN_AGE, gateActivity, packSafetyErrors, preGateActivities, preGateTemplates, SAFE_PRE_EQUIPMENT, SAFETY_RULES, withinSafePre } from './packs/safety';
export type { Gate, GateInput, SafetyRule } from './packs/safety';

// The packs in the first bundle (D-V4P-L7-05): the launch packs and the fallback. The nine later packs load lazily (loadPack).
export type BundledPackCode = 'drawing' | 'phonetics' | 'gymnastics' | 'general';
export const PACKS: Record<BundledPackCode, ExpertisePack> = { drawing, phonetics, gymnastics, general };
export const LAUNCH_PACKS: Exclude<BundledPackCode, 'general'>[] = ['drawing', 'phonetics', 'gymnastics'];

// Synchronous: a bundled pack, else a later pack already loaded this session (await loadPack(code) first), else general.
// G+5 release gate (C-3): with real families on, a physical pack held for qualified-coach sign-off resolves to general (fail closed).
// Default options leave behaviour unchanged.
export function getPack(code: PackCode, opts?: ReleaseOptions): ExpertisePack {
  const pack = (PACKS as Partial<Record<PackCode, ExpertisePack>>)[code] ?? peekPack(code) ?? general;
  return packReleaseState(pack, opts).usable ? pack : general;
}
// Classifies over every subject's manifest (order matters only for ties: earlier wins, launch packs first).
export function classifyExpertise(text: string): Classification {
  return classifyWith(Object.values(PACK_MANIFESTS), text);
}
// W2.11: the founder's input/output contract; an unknown discipline resolves the general pack (same rule as getPack).
export function resolveCurriculum(req: CurriculumRequest, opts?: ReleaseOptions): CurriculumResult {
  const pack = (PACKS as Partial<Record<PackCode, ExpertisePack>>)[req.discipline] ?? peekPack(req.discipline) ?? general;
  const release = packReleaseState(pack, opts);
  if (release.usable) return resolveFrom(pack, req);
  // Held for sign-off: no plan, the clear state travels with the result.
  return { ...resolveFrom(pack, { discipline: req.discipline }), objectives: [], progression: [], sequence: [], programme: '', held: release };
}
export { applyTemplate, loadTemplates, loadTemplatesChecked, MAX_TEMPLATES, packStarterTemplate, saveTemplate, templateFromBatch, templatesKey } from './batchTemplates';
export type { ApplyResult, BatchTemplate, TemplateKV } from './batchTemplates';
