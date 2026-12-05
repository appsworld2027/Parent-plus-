// V7 S-05 (v4 view `talk`): "I would rather start from a sample". Samples are explicit starting points the coach chooses; the talk drafter never swaps one in.
import { describe, expect, it } from 'vitest';
import { SAMPLE_NOTE, SAMPLE_PATHS, samplePath, validateStages, promiseIn } from '../src/teachingpath/path';
describe('sample paths', () => {
  it('SM-01 clay, dance, karate and phonics exist and every stage list validates', () => {
    for (const k of ['clay', 'dance', 'karate', 'phonics']) { expect(SAMPLE_PATHS[k]).toBeTruthy(); expect(validateStages(SAMPLE_PATHS[k].stages)).toBeNull(); expect(SAMPLE_PATHS[k].stages.length).toBe(3); }
  });
  it('SM-02 no sample promises an outcome or a date', () => { for (const v of Object.values(SAMPLE_PATHS)) for (const g of v.stages) expect(promiseIn([g.name, g.when, ...g.acts, ...g.signs])).toBeNull(); });
  it('SM-03 using a sample returns a copy and a source label saying it is not expert reviewed; editing it never changes the sample', () => {
    const r = samplePath('clay')!; expect(r.source).toContain('Sample'); expect(r.source).toContain('not reviewed by an expert');
    r.stages[0].name = 'Changed'; expect(samplePath('clay')!.stages[0].name).toBe('Making friends with clay'); expect(samplePath('nope')).toBeNull();
  });
  it('SM-04 the note tells the coach samples are starting points', () => { expect(SAMPLE_NOTE).toMatch(/starting points/); expect(SAMPLE_NOTE).toMatch(/No expert has reviewed them/); });
});
