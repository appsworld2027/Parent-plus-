// V6.6 (10-V6.6-CHANGES 6.4): the app and the three functions read the same description of what is asked and answered.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { APP_WAITS_MS, secondOf, SERVER_MS } from '../src/contracts/reviewAi';

test('the server’s copy is the app’s file, byte for byte', () => {
  expect(readFileSync('supabase/functions/_shared/review/contract.ts', 'utf8')).toBe(readFileSync('src/contracts/reviewAi.ts', 'utf8'));
});
test('the server answers before the app gives up, and sorting never takes longer than 15 seconds', () => {
  for (const k of ['words', 'sort', 'moment'] as const) expect(SERVER_MS[k]).toBeLessThan(APP_WAITS_MS[k]);
  expect(APP_WAITS_MS.sort).toBe(15_000);
});
test('a line knows its second, unless the coach changed the words', () => {
  const heard = { text: 'Good class. Mira was brave. Next time cones.', parts: [{ at: 1, text: 'Good class.' }, { at: 4, text: 'Mira was brave.' }, { at: 9, text: 'Next time cones.' }] };
  expect(['Good', 'Mira', 'brave', 'Next', 'cones'].map(w => secondOf(heard, heard.text, heard.text.indexOf(w)))).toEqual([1, 4, 4, 9, 9]);
  expect(secondOf(heard, 'Other words', 0)).toBeNull(); expect(secondOf({ text: '', parts: [] }, '', 0)).toBeNull();
});
