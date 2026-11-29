import { describe, expect, it } from 'vitest';
import { addStage, removeStage, MAX_VERSIONS, approvePath, emptyPath, parentView, saveDraft, templateDrafter, validateStages, draftWithFallback, type Stage, type PathDrafter } from '../src/teachingpath/path';
const good: Stage[] = [{ name: 'Making friends with clay', when: 'First 1–3 months', acts: ['Roll and press'], signs: ['Touches clay without hesitation'] }];
describe('teaching path rules (slice B1)', () => {
  it('TP-01 a typed talk about clay gives an editable 3–4 stage draft labelled as a template draft', async () => {
    const d = await templateDrafter.draft({ talk: 'First month we roll and pinch clay. When a child is ready we make pinch pots.' });
    expect(d.stages.length).toBeGreaterThanOrEqual(3); expect(d.stages.length).toBeLessThanOrEqual(4);
    expect(d.source).toMatch(/template/i); expect(validateStages(d.stages)).toBeNull();
  });
  it('TP-01 an unknown subject still gives a usable generic draft that quotes the coach', async () => {
    const d = await templateDrafter.draft({ talk: 'We start with warm-up games and then simple routines.' });
    expect(d.stages.length).toBeGreaterThanOrEqual(3); expect(JSON.stringify(d.stages)).toContain('warm-up games');
  });
  it('TP-02 a blank talk is refused', async () => { await expect(templateDrafter.draft({ talk: '   ' })).rejects.toThrow(/describe/i); });
  it('TP-03 a failed drafter leaves a manual blank path, never an empty screen', async () => {
    const broken: PathDrafter = { draft: async () => { throw new Error('down'); } };
    const r = await draftWithFallback(broken, 'We roll clay'); expect(r.failed).toBe(true); expect(r.stages.length).toBe(1); expect(r.stages[0].name).toBe('');
  });
  it('TP-04 validation: names required, up to 6 stages, 6 items each, 120 characters', () => {
    expect(validateStages([])).toMatch(/at least one stage/); expect(validateStages([good[0], { ...good[0], name: ' ' }])).toMatch(/Stage 2: .*name/);
    expect(validateStages(Array(7).fill(good[0]))).toMatch(/up to 6/); expect(validateStages([{ ...good[0], acts: Array(7).fill('x') }])).toMatch(/up to 6/);
    expect(validateStages([{ ...good[0], signs: ['x'.repeat(121)] }])).toMatch(/120/); expect(validateStages(good)).toBeNull();
  });
  it('TP-05 nothing is visible to parents until approved; a draft never leaks', () => {
    let p = saveDraft(emptyPath('b1'), good, 'Template draft'); expect(parentView(p)).toBeNull();
    p = approvePath(p, new Date('2026-11-29T10:00:00Z')); expect(parentView(p)?.stages[0].name).toBe('Making friends with clay');
  });
  it('TP-06 approving keeps versions; a new unapproved edit does not change what parents see', () => {
    let p = approvePath(saveDraft(emptyPath('b1'), good, 's'), new Date('2026-11-29T10:00:00Z'));
    p = saveDraft(p, [{ ...good[0], name: 'Edited, not approved' }], 's'); expect(parentView(p)?.stages[0].name).toBe('Making friends with clay'); expect(p.versions).toHaveLength(1);
    p = approvePath(p, new Date('2026-11-30T10:00:00Z')); expect(p.versions.map(v => v.version)).toEqual([1, 2]); expect(parentView(p)?.version).toBe(2); expect(p.draft).toBeNull();
  });
  it('TP-07 approving an invalid or missing draft is refused and changes nothing', () => {
    const p = emptyPath('b1'); expect(() => approvePath(p, new Date())).toThrow(/no draft/i);
    const bad = saveDraft(p, [{ ...good[0], name: '' }], 's'); expect(() => approvePath(bad, new Date())).toThrow(/name/);
  });
  it('TP-08 the stored path is a copy: later edits to the input do not change an approved version', () => {
    const input = structuredClone(good); const drafted = saveDraft(emptyPath('b1'), input, 's'); input[0].name = 'mutated'; const p = approvePath(drafted, new Date());
    expect(parentView(p)?.stages[0].name).toBe('Making friends with clay');
  });
  it('TP-16 the coach can add stages up to 6 and remove them down to 1', () => {
    let st = [...good]; for (let i = 0; i < 9; i++) st = addStage(st); expect(st).toHaveLength(6); expect(st[5]).toEqual({ name: '', when: '', acts: [], signs: [] });
    expect(removeStage(st, 0)).toHaveLength(5); expect(removeStage([good[0]], 0)).toHaveLength(1);
  });
  it('TP-17 only the latest versions are kept, and version numbers keep counting', () => {
    let p = emptyPath('b1'); for (let i = 0; i < MAX_VERSIONS + 3; i++) p = approvePath(saveDraft(p, good, 's'), new Date());
    expect(p.versions).toHaveLength(MAX_VERSIONS); expect(parentView(p)?.version).toBe(MAX_VERSIONS + 3); expect(p.versions[0].version).toBe(4);
  });
});
