// "Remind me later" belongs to one coach in one academy, not to the phone (review of #765). So does the visit before this one (QA-DEF-13350).
import { expect, test } from 'vitest';
import { createPutOff, createVisits, VISIT_MS } from '../src/v6/today/putOff';

test('put off for this coach in this academy only', () => {
  const later = createPutOff();
  later.add('coach-1', 'academy-1');
  expect([later.has('coach-1', 'academy-1'), later.has('coach-2', 'academy-1'), later.has('coach-1', 'academy-2')]).toEqual([true, false, false]);
});
test('the visit before this one is kept for half an hour, for this coach in this academy only', () => {
  const visits = createVisits(), long = '2026-11-01T03:30:00Z';
  visits.keep('coach-1', 'academy-1', long, 1000); visits.keep('coach-3', 'academy-1', null, 1000);
  expect(visits.find('coach-1', 'academy-1', 1000 + VISIT_MS - 1)).toEqual({ at: long });
  expect(visits.find('coach-3', 'academy-1', 2000)).toEqual({ at: null }); // a first visit is known too: it is not "not looked up yet"
  expect([visits.find('coach-2', 'academy-1', 2000), visits.find('coach-1', 'academy-2', 2000), visits.find('coach-1', 'academy-1', 1000 + VISIT_MS), visits.find('coach-1', 'academy-1', 999)]).toEqual([null, null, null, null]);
});
