// V6-GAP-23: the activities of a class are the stages of its lesson, each with a key that stays the same every time that lesson is taught (src/contracts/classReview.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { ACTIVITY_KEY, CLASS_REVIEW_LIMITS } from '../src/contracts/classReview';
import type { ExpertisePack, PackCode } from '../src/curriculum';
import { addActivityToPlan, buildPlan, editStage } from '../src/teaching';
import { activitiesOf, buildsOf } from '../src/v6/classes/activities';
import { COURSE_FILES } from './support/courses';

const CODES = Object.keys(COURSE_FILES) as PackCode[]; let packs: Record<string, ExpertisePack>;
beforeAll(async () => { packs = Object.fromEntries(await Promise.all(CODES.map(async c => [c, await COURSE_FILES[c]!()]))); });
const lesson = (code: string, n = 0, minutes = 60) => { const pack = { ...packs[code], physical: false }; return buildPlan({ pack, templateId: pack.sessionTemplates[n].id, minutes }); };

describe('the activities of a class', () => {
  it.each(CODES)('%s: every stage of every lesson has its own key, of the form the database takes', code => {
    packs[code].sessionTemplates.forEach((x, n) => { const all = activitiesOf(lesson(code, n), packs[code]);
      expect(all.map(a => a.name)).toEqual(lesson(code, n).stages.map(s => s.title)); expect(new Set(all.map(a => a.key)).size, x.id).toBe(all.length);
      for (const a of all) { expect(a.key).toMatch(ACTIVITY_KEY); expect(a.key.startsWith(`lib:${code}:${x.id}:`)).toBe(true); expect(a.key.length).toBeLessThanOrEqual(CLASS_REVIEW_LIMITS.activityKey); expect(a.name.length).toBeLessThanOrEqual(CLASS_REVIEW_LIMITS.activityName); }
    });
  });
  it('a longer class or an added idea changes no key', () => {
    const pack = packs.drawing, plan = lesson('drawing'), keys = activitiesOf(plan, pack).map(a => a.key); expect(activitiesOf(lesson('drawing', 0, 90), pack).map(a => a.key)).toEqual(keys);
    expect(activitiesOf(addActivityToPlan(plan, pack.activities[0], pack), pack).map(a => a.key)).toEqual(keys);
  });
  it('a stage the coach renamed is one they typed; the others keep their keys', () => {
    const plan = lesson('drawing'), all = activitiesOf(editStage(plan, 1, { title: ' Beam  walk. ' }), packs.drawing), before = activitiesOf(plan, packs.drawing);
    expect(all[1].key).toBe('own:beam walk'); expect([all[0], all[2]]).toEqual([before[0], before[2]]);
  });
  it('a title corrected in a newer edition of the course keeps the key of a plan saved before (P358)', () => {
    const plan = lesson('drawing'), pack = packs.drawing, newer = { ...pack, version: pack.version + 1, sessionTemplates: pack.sessionTemplates.map(x => ({ ...x, stages: x.stages.map(s => ({ ...s, title: `${s.title} again` })) })) };
    expect(activitiesOf(plan, newer).map(a => a.key)).toEqual(activitiesOf(plan, pack).map(a => a.key));
  });
  it('a name longer than the database takes is cut', () => expect(activitiesOf(editStage(lesson('drawing'), 0, { title: 'a'.repeat(300) }), packs.drawing)[0].name).toHaveLength(CLASS_REVIEW_LIMITS.activityName));
  it('twice the same name is one activity; a stage without a letter in its name has none', () => {
    const plan = lesson('drawing'), twice = editStage(editStage(plan, 1, { title: 'Beam walk' }), 2, { title: 'beam walk' }); expect(activitiesOf(twice, packs.drawing).filter(a => a.key === 'own:beam walk')).toHaveLength(1);
    expect(activitiesOf({ ...plan, stages: plan.stages.map((s, i) => (i ? s : { ...s, title: '…' })) }, packs.drawing)).toHaveLength(plan.stages.length - 1);
  });
  it('a plan of the coach’s own words has no activities, and none is made up', () => { expect(activitiesOf(null, packs.drawing)).toEqual([]); expect(activitiesOf({ ...lesson('drawing'), stages: [] }, packs.drawing)).toEqual([]); });
  it('without the course the names of a saved plan still count, as typed ones', () => expect(activitiesOf(lesson('drawing'), null).every(a => a.key.startsWith('own:'))).toBe(true));
  it('"Builds" is what the whole lesson looks for, at most three words; no stage gets a skill of its own', () => {
    for (const code of CODES) for (let n = 0; n < packs[code].sessionTemplates.length; n++) { const plan = lesson(code, n), b = buildsOf(plan); expect(b.length).toBeLessThanOrEqual(3); expect(b.map(s => s.toLowerCase())).toEqual(plan.observe.map(s => s.toLowerCase())); }
    expect(buildsOf(null)).toEqual([]); expect(activitiesOf(lesson('drawing'), packs.drawing)[0]).toEqual({ key: expect.any(String), name: expect.any(String), kind: 'warmup', minutes: expect.any(Number) });
  });
});
