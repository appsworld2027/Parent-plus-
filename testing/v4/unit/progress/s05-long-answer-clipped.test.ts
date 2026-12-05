// S-05 (reviewer P53 gap): a long spoken answer is clipped to the 120-character limit, never rejected, and the draft still validates.
import { describe, expect, it } from 'vitest';
import { MAX_TEXT, templateDrafter, validateStages } from '../../../../src/teachingpath/path';
describe('S-05 long answers are clipped, not rejected', () => {
  it('S05-CLIP-1 a 400-character answer becomes one clipped line within the limit', async () => {
    const long = 'We start with songs and clapping games '.repeat(11);
    const r = await templateDrafter.draft({ talk: long, answers: [long, 'Joins in', 'Paints alone', 'Shares work'] });
    for (const st of r.stages) for (const t of [...st.acts, ...st.signs]) expect(t.length).toBeLessThanOrEqual(MAX_TEXT);
    expect(r.stages[0].acts[0].endsWith('…')).toBe(true); expect(r.stages[0].acts[0].startsWith('We start with songs')).toBe(true);
    expect(validateStages(r.stages)).toBeNull();
  });
});
