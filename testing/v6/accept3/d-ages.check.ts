// P303: which courses have lessons and ideas for which ages (facts for judging the ages finding).
import { writeFileSync } from 'node:fs'; import { test } from 'vitest'; import { ALL_PACK_CODES, loadPackResult } from '../../../src/curriculum';
test('ages', async () => {
  const out: string[] = [];
  for (const c of ALL_PACK_CODES) { const p = (await loadPackResult(c)).pack; out.push([c, p.physical ? 'movement' : '', ...['3-5', '6-8', '9-12', '13+'].map(b => `${b}: ${p.sessionTemplates.filter(t => t.ageBands.includes(b as never)).length} lessons ${p.activities.filter(t => t.ageBands.includes(b as never)).length} ideas`)].join(' | ')); }
  writeFileSync(`${process.env.A3_OUT ?? '.'}/ages.txt`, out.join('\n') + '\n');
});
