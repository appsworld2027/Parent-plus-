import { describe, expect, it } from 'vitest';
import { validateUpdate, TEMPLATE_GAP, UPDATE_PHONE } from '../src/classshare/plan';
import { todayClassesSummary } from '../src/today/todayHeader';

// QA round 2 (P104): QA-DEF-3304 plural on Today's classes; QA-DEF-3602 class update template gaps and phone numbers.
describe('Today classes summary wording (QA-DEF-3304)', () => {
  it('uses the singular for one class', () => {
    expect(todayClassesSummary(1, 1)).toBe('1 class · 1 cancelled');
    expect(todayClassesSummary(0, 2)).toBe('0 classes · 2 cancelled');
    expect(todayClassesSummary(2, 0)).toBe('2 classes · 0 cancelled');
  });
});
describe('class update validation (QA-DEF-3602)', () => {
  const names = ['Fictional Ria'];
  it('refuses an unfilled template value', () => {
    expect(validateUpdate('Bring {item} on {day}.', names)).toBe(TEMPLATE_GAP);
    expect(validateUpdate('Bring {{item}} tomorrow', names)).toBe(TEMPLATE_GAP);
  });
  it('refuses a phone number', () => {
    expect(validateUpdate('Call 98765 43210 for the kit', names)).toBe(UPDATE_PHONE);
    expect(validateUpdate('Call 9876543210', names)).toBe(UPDATE_PHONE);
  });
  it('still allows ordinary text with dates, times and counts', () => {
    expect(validateUpdate('4 children joined on 2026-12-05 at 17:30. See you next class!', names)).toBeNull();
  });
});
