// "Remind me later" belongs to one coach in one academy, not to the phone (review of #765).
import { expect, test } from 'vitest';
import { createPutOff } from '../src/v6/today/putOff';

test('put off for this coach in this academy only', () => {
  const later = createPutOff();
  later.add('coach-1', 'academy-1');
  expect([later.has('coach-1', 'academy-1'), later.has('coach-2', 'academy-1'), later.has('coach-1', 'academy-2')]).toEqual([true, false, false]);
});
