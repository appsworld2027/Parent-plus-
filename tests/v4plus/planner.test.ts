// V4P-W1-04..10: module M11 next-class plan (requirements 11.02–11.09, 11.11). Pure; deterministic.
import { describe, expect, it } from 'vitest';
import { getPack, LAUNCH_PACKS, type ExpertisePack } from '../../src/curriculum';
import { addActivityToPlan, buildPlan, editStage, reusePlan } from '../../src/teaching';

const drawing = getPack('drawing');
const sum = (p: { stages: { minutes: number }[] }) => p.stages.reduce((n, s) => n + s.minutes, 0);

describe('buildPlan', () => {
  it('builds from the pack session templates (11.02) with one objective (11.04) and pack version', () => {
    const p = buildPlan({ pack: drawing, minutes: 60 });
    const t = drawing.sessionTemplates.find(x => x.id === p.templateId)!;
    expect(t).toBeDefined();
    expect(p.objective).toBe(t.objective);
    expect(typeof p.objective).toBe('string');
    expect(p.pack).toBe('drawing');
    expect(p.curriculumVersion).toBe(drawing.version);
  });
  it.each([30, 45, 60, 90])('stage minutes sum to the duration for every launch pack (11.03, %i min)', minutes => {
    for (const code of [...LAUNCH_PACKS, 'general' as const]) {
      const p = buildPlan({ pack: getPack(code), minutes });
      expect(sum(p)).toBe(minutes);
      expect(p.minutes).toBe(minutes);
      expect(p.stages.every(s => s.minutes >= 1)).toBe(true);
    }
  });
  it('stages run warm-up, main, explore or practice, close (11.05)', () => {
    expect(buildPlan({ pack: drawing, minutes: 45 }).stages.map(s => s.kind)).toEqual(['warmup', 'main', 'explore', 'close']);
  });
  it('largest-remainder rounding (ties go to the later stage): 45 min over weights 1,3,2,1 → 6,19,13,7', () => {
    const p = buildPlan({ pack: drawing, minutes: 45, templateId: 'dr-shapes-characters' });
    expect(p.stages.map(s => s.minutes)).toEqual([6, 19, 13, 7]);
  });
  it('materials come from the template (11.06) and 2–3 observation areas (11.07)', () => {
    const p = buildPlan({ pack: drawing, minutes: 60, templateId: 'dr-colour-mixing' });
    expect(p.materials).toEqual(['poster colours', 'brushes', 'water cups', 'old plates']);
    expect(p.observe.length).toBeGreaterThanOrEqual(2);
    expect(p.observe.length).toBeLessThanOrEqual(3);
  });
  it('age band and level refine the template choice (11.08)', () => {
    const young = buildPlan({ pack: drawing, minutes: 60, ageBand: '3-5' });
    expect(drawing.sessionTemplates.find(t => t.id === young.templateId)!.ageBands).toContain('3-5');
    const inter = buildPlan({ pack: drawing, minutes: 60, ageBand: '9-12', level: 'intermediate' });
    expect(inter.templateId).toBe('dr-observe-object');
  });
  it('equipment the coach lacks rules a template out; on a physical pack nothing unsafe is ever a fallback (G+1 gate, safety-gate.test.ts)', () => {
    const p = buildPlan({ pack: getPack('gymnastics'), minutes: 45, equipment: ['open floor space', 'mats'] });
    expect(p.templateId).not.toBe('gy-jumps');
    // No equipment yet = gated: a ground-level template, never the full list.
    expect(['open floor space', 'mats']).toEqual(expect.arrayContaining(getPack('gymnastics').sessionTemplates.find(t => t.id === buildPlan({ pack: getPack('gymnastics'), minutes: 45, equipment: [] }).templateId)!.equipment));
  });
  it('avoids the last 3 used templates when possible', () => {
    const p = buildPlan({ pack: drawing, minutes: 60, recentTemplateIds: ['dr-shapes-characters', 'dr-lines-patterns', 'dr-colour-mixing'] });
    expect(['dr-shapes-characters', 'dr-lines-patterns', 'dr-colour-mixing']).not.toContain(p.templateId);
  });
  it('"Another idea" picks the next template deterministically (11.09)', () => {
    const a = buildPlan({ pack: drawing, minutes: 60 });
    const b = buildPlan({ pack: drawing, minutes: 60, another: 1 });
    expect(b.templateId).not.toBe(a.templateId);
    expect(buildPlan({ pack: drawing, minutes: 60, another: 1 })).toEqual(b);
  });
  it('roadmap week (1-based) templates are preferred when a week is given', () => {
    expect(buildPlan({ pack: drawing, minutes: 60, roadmapWeek: 4 }).templateId).toBe('dr-observe-object');
  });
  it('rejects a non-positive or absurd duration', () => {
    expect(() => buildPlan({ pack: drawing, minutes: 0 })).toThrow(/duration/);
    expect(() => buildPlan({ pack: drawing, minutes: 600 })).toThrow(/duration/);
  });
  it('a pack with no templates throws a readable error', () => {
    expect(() => buildPlan({ pack: { ...drawing, sessionTemplates: [] } as ExpertisePack, minutes: 60 })).toThrow(/no session templates/);
  });
});

describe('editing and reuse', () => {
  const plan = buildPlan({ pack: drawing, minutes: 60, templateId: 'dr-shapes-characters' });
  it('edits any stage; changing minutes updates the plan total (11.09)', () => {
    const e = editStage(plan, 1, { title: 'Build a robot', steps: ['Use squares only.'], minutes: plan.stages[1].minutes + 5 });
    expect(e.stages[1].title).toBe('Build a robot');
    expect(e.stages[1].steps).toEqual(['Use squares only.']);
    expect(e.minutes).toBe(65);
    expect(sum(e)).toBe(65);
    expect(plan.stages[1].title).toBe('Build a character'); // original untouched
  });
  it('rejects an out-of-range stage or empty title', () => {
    expect(() => editStage(plan, 9, { title: 'x' })).toThrow(/stage/);
    expect(() => editStage(plan, 0, { title: '  ' })).toThrow(/title/);
    expect(() => editStage(plan, 0, { minutes: 0 })).toThrow(/minutes/);
  });
  it('an edit carrying contact details or sales words is refused (16.12)', () => {
    expect(() => editStage(plan, 0, { steps: ['Call 98765 43210'] })).toThrow(/contact/);
  });
  it('reuses an approved plan on another batch with the same pack only (11.11)', () => {
    expect(reusePlan(plan, 'drawing', 'a2')?.batchId).toBe('a2');
    expect(reusePlan(plan, 'phonetics', 'n1')).toBeNull();
  });
  it('"Add to next class" inserts a Try This idea into the explore stage, total unchanged (12.07)', () => {
    const idea = drawing.activities.find(a => a.id === 'dr-a-mirror')!; // 10 min
    const p = addActivityToPlan(plan, idea, drawing);
    const explore = p.stages.find(s => s.kind === 'explore')!;
    expect(explore.steps[0]).toBe('Try this: Mirror halves (10 min)');
    expect(explore.minutes).toBeGreaterThanOrEqual(10);
    expect(sum(p)).toBe(60);
    expect(p.stages.find(s => s.kind === 'main')!.minutes).toBeGreaterThanOrEqual(5);
  });
});
