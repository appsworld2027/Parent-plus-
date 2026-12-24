// "Remind me later" belongs to one coach in one academy, not to the phone (review of #765), and to one day: on a phone the app may stay open for weeks (QA-DEF-13350).
import { expect, test } from 'vitest';
import { createPutOff } from '../src/v6/today/putOff';

test('put off for this coach in this academy only, and only for that day', () => {
  const later = createPutOff();
  later.add('coach-1', 'academy-1', '2026-12-21');
  expect([later.has('coach-1', 'academy-1', '2026-12-21'), later.has('coach-2', 'academy-1', '2026-12-21'), later.has('coach-1', 'academy-2', '2026-12-21'), later.has('coach-1', 'academy-1', '2026-12-22')]).toEqual([true, false, false, false]);
});
