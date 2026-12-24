// Course & Curriculum Engine: public interface (docs/engineering/coach-v4plus/ARCHITECTURE.md section 16).
import { classifyWith } from './classify';
import { drawing } from './packs/drawing';
import { general } from './packs/general';
import { gymnastics } from './packs/gymnastics';
import { phonetics } from './packs/phonetics';
import { ALL_PACK_CODES, PACK_MANIFESTS } from './packs/manifests';
import { peekPack } from './loader';
import { resolveFrom } from './resolve';
import type { CurriculumRequest, CurriculumResult } from './resolve';
import type { Classification, ExpertisePack, PackCode } from './types';

export type * from './types';
export { COACH_TYPE_IDS, JOURNEY_STAGES, PLACE_TYPES } from './types';
export { coachTypeErrors, courseErrors, ITEM_LISTS, tagErrors } from './check';
export { packGuardErrors, textGuardError } from './guards';
export { claimError, CLAIMS } from './claims'; // shared honest-copy claim list (L6)
export { normaliseText } from './classify';
export { fnv1a, turnOf } from './hash';
export type { CurriculumInput, CurriculumRequest, CurriculumResult, CurriculumWeek } from './resolve';
// W5 (lane L7): lazy packs, the physical safety gate and the fixed pre-gate kit. Consumers use these, never local copies.
export { ALL_PACK_CODES, LATER_PACK_CODES, PACK_LOADERS, PACK_MANIFESTS } from './registry';
export type { LaterPackCode, PackLoader, PackLoaders, PackManifest } from './registry';
export { DRAFT_NOTICE_EN, DRAFT_NOTICE_KEY, packReleaseState } from './releaseNotice';
export type { ReleaseState } from './releaseNotice';
export { createPackCache, loadCoachType, loadPack, loadPackResult, parseCourse, peekPack } from './loader';
export { connectCourses } from './coursesService';
export { createPublished } from './published';
export type { Published, PublishedReader, PublishedStore } from './published';
export { pickCoachLine, pickItem, pickLesson, planFits, safeCourse, needsOf, waitsFor } from './pick';
export { agesOfClass, subjectOfClass, youngestInName } from './classFacts';
export type { ClassSubject } from './classFacts';
export type { CoachFacts, PastIdea, Pick, PickFact } from './pick';
export type { FallBack, LoadResult } from './loader';
export { BAND_MIN_AGE, BUILDS_ON, FIRST_LESSONS, gateActivity, packSafetyErrors, preGateActivities, preGateTemplates, SAFE_PRE_EQUIPMENT, SAFETY_RULES, withinSafePre } from './packs/safety';
export type { Gate, GateInput, SafetyRule } from './packs/safety';

// The packs in the first bundle (D-V4P-L7-05): the launch packs and the fallback. The nine later packs load lazily (loadPack).
export type BundledPackCode = 'drawing' | 'phonetics' | 'gymnastics' | 'general';
export const PACKS: Record<BundledPackCode, ExpertisePack> = { drawing, phonetics, gymnastics, general };
export const LAUNCH_PACKS: Exclude<BundledPackCode, 'general'>[] = (['drawing', 'phonetics', 'gymnastics'] as const).filter(c => !(PACK_MANIFESTS[c] as { held?: string }).held);

const held = (code: PackCode): boolean => Object.prototype.hasOwnProperty.call(PACK_MANIFESTS, code) && !!PACK_MANIFESTS[code].held;
/** True while the coach of this subject gets the general course because nobody has read their own yet. A screen then shows the line `shell.course-held` with the subject. Ask after loadPack(code). */
export const courseHeld = (code: PackCode): boolean => held(code) && !peekPack(code);
// Synchronous: the course loaded this session (await loadPack(code) first; it may be a newer published copy), else a bundled pack, else general.
export function getPack(code: PackCode): ExpertisePack {
  return peekPack(code) ?? (held(code) ? undefined : (PACKS as Partial<Record<PackCode, ExpertisePack>>)[code]) ?? peekPack('general') ?? general;
}
// Classifies over the manifest of every subject whose course is ready (order matters only for ties: earlier wins, launch packs first).
// Pure, so results are remembered per text (P204 perf: derivePersona classifies every batch name several times in one Today load).
// Bounded: when full the oldest entry goes. Results are frozen because they are shared.
const READY = ALL_PACK_CODES.map(c => PACK_MANIFESTS[c]);
const CLASSIFY_MEMO_MAX = 1000;
const classifyMemo = new Map<string, Classification>();
export function classifyExpertise(text: string): Classification {
  const hit = classifyMemo.get(text);
  if (hit) return hit;
  const result = Object.freeze(classifyWith(READY, text));
  if (classifyMemo.size >= CLASSIFY_MEMO_MAX) classifyMemo.delete(classifyMemo.keys().next().value as string);
  classifyMemo.set(text, result);
  return result;
}
// W2.11: the founder's input/output contract; an unknown discipline resolves the general pack (same rule as getPack).
export function resolveCurriculum(req: CurriculumRequest): CurriculumResult {
  return resolveFrom(getPack(req.discipline), req);
}
export { applyTemplate, loadTemplates, loadTemplatesChecked, MAX_TEMPLATES, packStarterTemplate, saveTemplate, templateFromBatch, templatesKey } from './batchTemplates';
export type { ApplyResult, BatchTemplate, TemplateKV } from './batchTemplates';
