// Public entry without the courses that lie in the app (index.ts holds those, for screens that need one at once): the subjects, the checks, the gate, the choice of a lesson and the loader.
// What a visitor's page and the first screens import (QA-DEF-1101).
import { peekPack } from './loader';
import { PACK_MANIFESTS } from './packs/manifests';
import type { PackCode } from './types';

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

const held = (code: PackCode): boolean => Object.prototype.hasOwnProperty.call(PACK_MANIFESTS, code) && !!PACK_MANIFESTS[code].held;
/** True while the coach of this subject gets the general course because nobody has read their own yet. A screen then shows the line `shell.course-held` with the subject. Ask after loadPack(code). */
export const courseHeld = (code: PackCode): boolean => held(code) && !peekPack(code);
export { classifyExpertise } from './names';
export { applyTemplate, loadTemplates, loadTemplatesChecked, MAX_TEMPLATES, packStarterTemplate, saveTemplate, templateFromBatch, templatesKey } from './batchTemplates';
export type { ApplyResult, BatchTemplate, TemplateKV } from './batchTemplates';
