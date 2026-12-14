// W2.7 teaching path bridge (src/teachingpath/bridge.ts): 13.08 an approved roadmap becomes a teaching path version
// (existing approve/version rules TP-05..07), links plans to sessions and keeps its curriculum_version until the coach
// accepts an update; 13.10 the parent summary uses only approved themes. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { createEventBus } from '../../src/experience';
import { buildRoadmap, editRoadmap } from '../../src/teaching';
import {
  acceptCurriculumUpdate, approveRoadmapPath, curriculumUpdate, curriculumVersionOf, programmeSummary, roadmapStages, shareRoadmapPath,
} from '../../src/teachingpath/bridge';
import { approvePath, emptyPath, parentView, saveDraft } from '../../src/teachingpath/path';
import { loadPath, savePathLocal, type KV } from '../../src/teachingpath/store';
import { NOW, TZ, weekly } from './fixtures';

const drawing = getPack('drawing');
const roadmap = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: weekly('a1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ });
const LATER = new Date('2026-12-15T05:00:00Z');
const memKV = (): KV & { data: Map<string, string> } => { const data = new Map<string, string>(); return { data, getItem: async k => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); }, removeItem: async k => { data.delete(k); } }; };

describe('13.08 approving a roadmap makes a teaching path version', () => {
  it('one stage per week: the theme is the stage name, the week is its timing, the plan titles are the activities', () => {
    const st = roadmapStages(roadmap, drawing);
    expect(st).toHaveLength(4);
    expect(st.map(s => s.name)).toEqual(roadmap.weeks.map(w => w.theme));
    expect(st[0].when).toBe('Week 1');
    const titles = roadmap.weeks[0].templateIds.map(id => drawing.sessionTemplates.find(t => t.id === id)!.title);
    expect(st[0].acts).toEqual([...new Set(titles)]);
    expect(st.every(s => s.signs.length === 0)).toBe(true);
  });
  it('approval adds version 1 stamped with the curriculum version, links each session to its plan and returns RoadmapApproved (ids only)', () => {
    const r = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW);
    expect(r.path.versions).toHaveLength(1);
    expect(r.path.versions[0]).toMatchObject({ version: 1, curriculumVersion: drawing.version, approvedAt: NOW.toISOString() });
    expect(r.path.draft).toBeNull();
    expect(r.event).toEqual({ type: 'RoadmapApproved', batchId: 'a1', curriculumVersion: drawing.version, pathVersion: 1 });
    const all = roadmap.weeks.flatMap(w => w.sessions);
    expect(r.links).toEqual(all.map(s => ({ sessionId: s.sessionId, templateId: s.templateId })));
    expect(createEventBus().emit(r.event)).toEqual({ delivered: 0, failed: 0 });
  });
  it('a second approval is version 2; earlier versions are kept (TP-06); a pending hand draft stays a draft, never published', () => {
    const one = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    const withDraft = saveDraft(one, [{ name: 'A private idea', when: '', acts: [], signs: [] }], 'mine');
    const two = approveRoadmapPath(withDraft, editRoadmap(roadmap, { kind: 'rename', week: 0, theme: 'Colours of the sky' }), drawing, LATER);
    expect(two.path.versions.map(v => v.version)).toEqual([1, 2]);
    expect(two.event.pathVersion).toBe(2);
    expect(parentView(two.path)!.stages[0].name).toBe('Colours of the sky');
    expect(JSON.stringify(parentView(two.path))).not.toContain('A private idea');
    expect(two.path.draft?.stages[0].name).toBe('A private idea');
  });
  it('refuses a roadmap for another batch, and refuses promise wording in a theme (S-06)', () => {
    expect(() => approveRoadmapPath(emptyPath('b2'), roadmap, drawing, NOW)).toThrow('This roadmap belongs to another batch.');
    const promised = { ...roadmap, weeks: roadmap.weeks.map((w, i) => i ? w : { ...w, theme: 'Will master shading' }) };
    expect(() => approveRoadmapPath(emptyPath('a1'), promised, drawing, NOW)).toThrow('This reads as a promise about a child.');
  });
  it('the curriculum version survives saving and loading on the device', async () => {
    const kv = memKV();
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    await savePathLocal(kv, 'ac', p);
    const back = await loadPath(kv, 'ac', 'a1');
    expect(back.versions[0].curriculumVersion).toBe(drawing.version);
    expect(curriculumVersionOf(back)).toBe(drawing.version);
  });
  it('a damaged curriculum version on the device is dropped, not trusted (the path still loads)', async () => {
    const kv = memKV();
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    await kv.setItem('teachingpath:v1:ac:a1', JSON.stringify({ ...p, versions: p.versions.map(v => ({ ...v, curriculumVersion: 'two' })) }));
    const back = await loadPath(kv, 'ac', 'a1');
    expect(back.versions).toHaveLength(1);
    expect(back.versions[0].curriculumVersion).toBeUndefined();
  });
});

describe('13.08 an approved assignment keeps its curriculum version until the coach accepts an update', () => {
  const v2: ExpertisePack = { ...drawing, version: drawing.version + 1 };
  it('a newer pack version is offered as an update, never applied by itself', () => {
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    expect(curriculumUpdate(p, drawing)).toBeNull();
    expect(curriculumUpdate(p, v2)).toEqual({ from: drawing.version, to: v2.version });
    expect(curriculumVersionOf(p)).toBe(drawing.version);
  });
  it('accepting adds a new version with the same approved stages and returns CurriculumUpdateAccepted', () => {
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    const r = acceptCurriculumUpdate(p, v2.version, LATER);
    expect(r.path.versions).toHaveLength(2);
    expect(r.path.versions[1]).toMatchObject({ version: 2, curriculumVersion: v2.version });
    expect(r.path.versions[1].stages).toEqual(p.versions[0].stages);
    expect(r.event).toEqual({ type: 'CurriculumUpdateAccepted', batchId: 'a1', from: drawing.version, to: v2.version });
    expect(curriculumUpdate(r.path, v2)).toBeNull();
  });
  it('accepting with nothing approved, or to an older or equal version, is refused', () => {
    expect(() => acceptCurriculumUpdate(emptyPath('a1'), 2, LATER)).toThrow('There is no approved roadmap to update.');
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    expect(() => acceptCurriculumUpdate(p, drawing.version, LATER)).toThrow('That is not a newer curriculum version.');
  });
  it('a path approved by hand (no curriculum version) is never offered a curriculum update', () => {
    const hand = approvePath(saveDraft(emptyPath('a1'), [{ name: 'Clay', when: '', acts: [], signs: [] }], 'mine'), NOW);
    expect(curriculumVersionOf(hand)).toBeNull();
    expect(curriculumUpdate(hand, v2)).toBeNull();
  });
});

describe('13.10 parent-friendly programme summary', () => {
  it('reads only the latest approved version, never a draft', () => {
    expect(programmeSummary(emptyPath('a1'))).toBeNull();
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    expect(programmeSummary(p)).toBe(`This month we explore: ${roadmap.weeks.map(w => w.theme).join(', ')}.`);
    const drafted = saveDraft(p, [{ name: 'Secret new theme', when: '', acts: [], signs: [] }], 'mine');
    expect(programmeSummary(drafted)).not.toContain('Secret new theme');
  });
  it('carries no child content: only themes, and no names or counts', () => {
    const s = programmeSummary(approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path)!;
    expect(s).not.toMatch(/\d/);
  });
});

describe('13.08 sharing an approved roadmap path stores its curriculum version (fails safe)', () => {
  const approved = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
  it('calls the versioned function with the stages and curriculum version', async () => {
    const rpc = vi.fn(async () => ({ data: 1, error: null }));
    expect(await shareRoadmapPath({ rpc }, approved)).toEqual({ ok: true, version: 1 });
    expect(rpc).toHaveBeenCalledWith('publish_teaching_path_versioned', { target_batch: 'a1', new_stages: approved.versions[0].stages, new_curriculum_version: drawing.version });
  });
  it('when the versioned function is not on the server yet it falls back to the plain publish (version kept on the device)', async () => {
    const rpc = vi.fn(async (name: string) => name === 'publish_teaching_path_versioned' ? { data: null, error: { message: 'Could not find the function', code: 'PGRST202' } } : { data: 1, error: null });
    expect(await shareRoadmapPath({ rpc } as never, approved)).toEqual({ ok: true, version: 1 });
    expect(rpc).toHaveBeenLastCalledWith('publish_teaching_path', { target_batch: 'a1', new_stages: approved.versions[0].stages });
  });
  it('any other failure is reported and nothing is retried silently; no client means not shared', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'Not available', code: '42501' } }));
    expect(await shareRoadmapPath({ rpc } as never, approved)).toEqual({ ok: false, reason: 'Could not share with parents yet.' });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(await shareRoadmapPath(null, approved)).toEqual({ ok: false, reason: 'Sharing is not available right now.' });
  });
  it('a hand-written path (no curriculum version) uses the existing publish', async () => {
    const hand = approvePath(saveDraft(emptyPath('a1'), [{ name: 'Clay', when: '', acts: [], signs: [] }], 'mine'), NOW);
    const rpc = vi.fn(async () => ({ data: 3, error: null }));
    expect(await shareRoadmapPath({ rpc }, hand)).toEqual({ ok: true, version: 3 });
    expect(rpc).toHaveBeenCalledWith('publish_teaching_path', { target_batch: 'a1', new_stages: hand.versions[0].stages });
  });
});

describe('QA-452 MEDIUM: a hand edit of a roadmap path keeps its curriculum version', () => {
  it('approving an edited draft through the teaching path editor keeps the version it was edited from', () => {
    const p = approveRoadmapPath(emptyPath('a1'), roadmap, drawing, NOW).path;
    const edited = approvePath(saveDraft(p, [{ name: 'Our own first week', when: 'Week 1', acts: [], signs: [] }], 'Written by you'), LATER);
    expect(edited.versions[1].curriculumVersion).toBe(drawing.version);
    expect(curriculumVersionOf(edited)).toBe(drawing.version);
  });
});
