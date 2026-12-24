// Try this today: the line under the title says what the activity is, and what to get ready opens the steps, so nothing the course says is lost (QA-DEF-14002).
import { expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack } from '../src/curriculum';
import { stepsOf } from '../src/v6/classes/picked';

it('in every course each word of the preparation stands in the steps, before them', async () => {
  for (const code of ALL_PACK_CODES) for (const a of (await loadPack(code)).activities) {
    const said = a.preparation.filter(x => x !== 'None.'), steps = stepsOf(a);
    expect(steps.slice(said.length ? 1 : 0), a.id).toEqual(a.steps); if (said.length) expect(steps[0], a.id).toBe(said.join(' '));
  }
});
