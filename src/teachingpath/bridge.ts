// W2.7 teaching path bridge (requirements 13.08, 13.10; MODULE-CONTRACTS module 11 approveRoadmap, section 3.2 events).
// An approved four-week roadmap becomes a teaching path version through the existing approve/version rules (TP-05..07),
// stamped with the curriculum version it was built from. That version is kept until the coach accepts an update.
// Parents see it only through the existing approved-version parent view (publish_teaching_path; never a draft).
import type { ExpertisePack } from '../curriculum';
import type { ExperienceEvent } from '../experience';
import type { MonthRoadmap } from '../teaching';
import { approvePath, parentView, saveDraft, type Stage, type TeachingPath } from './path';
import { sharePath, type ShareResult } from './sync';

type Of<T extends ExperienceEvent['type']> = Extract<ExperienceEvent, { type: T }>;
export type SessionLink = { sessionId: string; templateId: string };

// One stage per week: the theme is the stage, the week number is its timing, the plan titles are what the class does.
export function roadmapStages(roadmap: MonthRoadmap, pack: ExpertisePack): Stage[] {
  const title = new Map(pack.sessionTemplates.map(t => [t.id, t.title]));
  return roadmap.weeks.map((w, i) => ({
    name: w.theme, when: `Week ${i + 1}`,
    acts: [...new Set(w.templateIds.map(id => title.get(id)).filter((t): t is string => !!t))].slice(0, 6), signs: [],
  }));
}

const stamp = (p: TeachingPath, curriculumVersion: number): TeachingPath =>
  ({ ...p, versions: p.versions.map((v, i) => i === p.versions.length - 1 ? { ...v, curriculumVersion } : v) });
const latest = (p: TeachingPath) => p.versions[p.versions.length - 1];

// 13.08: approve. A hand-written draft the coach had open stays a draft (never published by this step).
export function approveRoadmapPath(path: TeachingPath, roadmap: MonthRoadmap, pack: ExpertisePack, now: Date): { path: TeachingPath; event: Of<'RoadmapApproved'>; links: SessionLink[] } {
  if (path.batchId !== roadmap.batchId) throw new Error('This roadmap belongs to another batch.');
  const approved = stamp(approvePath(saveDraft(path, roadmapStages(roadmap, pack), 'Approved roadmap'), now), roadmap.curriculumVersion);
  const v = latest(approved);
  return {
    path: { ...approved, draft: path.draft },
    event: { type: 'RoadmapApproved', batchId: roadmap.batchId, curriculumVersion: roadmap.curriculumVersion, pathVersion: v.version },
    links: roadmap.weeks.flatMap(w => w.sessions.map(s => ({ sessionId: s.sessionId, templateId: s.templateId }))),
  };
}

export const curriculumVersionOf = (p: TeachingPath): number | null => latest(p)?.curriculumVersion ?? null;

// A newer pack version is only offered; it never changes an approved assignment by itself.
export function curriculumUpdate(p: TeachingPath, pack: ExpertisePack): { from: number; to: number } | null {
  const from = curriculumVersionOf(p);
  return from !== null && pack.version > from ? { from, to: pack.version } : null;
}

export function acceptCurriculumUpdate(p: TeachingPath, to: number, now: Date): { path: TeachingPath; event: Of<'CurriculumUpdateAccepted'> } {
  const v = latest(p);
  if (!v || v.curriculumVersion === undefined) throw new Error('There is no approved roadmap to update.');
  if (!(Number.isInteger(to) && to > v.curriculumVersion)) throw new Error('That is not a newer curriculum version.');
  const next = stamp(approvePath(saveDraft(p, v.stages, 'Curriculum update'), now), to);
  return { path: { ...next, draft: p.draft }, event: { type: 'CurriculumUpdateAccepted', batchId: p.batchId, from: v.curriculumVersion, to } };
}

// 13.10: what a parent reads in the app. Approved themes only; no child names, counts or dates.
export function programmeSummary(p: TeachingPath): string | null {
  const names = (parentView(p)?.stages ?? []).map(s => s.name.trim()).filter(Boolean);
  return names.length ? `This month we explore: ${names.join(', ')}.` : null;
}

// Share the latest approved version with its curriculum version. Until candidate 202612141860 is applied on the server the
// versioned function does not exist: then the plain publish runs and the version stays on the device. Never throws.
type Rpc = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }> };
const MISSING = /PGRST202|42883/;
export async function shareRoadmapPath(client: Rpc | null | undefined, p: TeachingPath): Promise<ShareResult> {
  const v = latest(p);
  if (!v || v.curriculumVersion === undefined || v.shared) return sharePath(client, p);
  if (!client) return { ok: false, reason: 'Sharing is not available right now.' };
  try {
    const r = await client.rpc('publish_teaching_path_versioned', { target_batch: p.batchId, new_stages: v.stages, new_curriculum_version: v.curriculumVersion });
    if (r.error) return MISSING.test(r.error.code ?? '') ? sharePath(client, p) : { ok: false, reason: 'Could not share with parents yet.' };
    return { ok: true, version: typeof r.data === 'number' ? r.data : null };
  } catch { return { ok: false, reason: 'Could not share with parents yet.' }; }
}
