// QA-DEF-2007: a planned leave date shows on the enrolment row.
import { describe, expect, it } from 'vitest';
import { enrolmentDates } from '../src/roster/model';

describe('enrolmentDates (QA-DEF-2007)', () => {
  it('shows only the start when no leave date is set', () => {
    expect(enrolmentDates({ starts_on: '2026-12-06', ends_on: null }, '2026-12-06')).toBe('From 2026-12-06');
  });
  it('shows a future leave date', () => {
    expect(enrolmentDates({ starts_on: '2026-12-06', ends_on: '2026-12-31' }, '2026-12-06')).toBe('From 2026-12-06 · Leaves after 2026-12-31');
  });
  it('says today is the last class when the leave date is today', () => {
    expect(enrolmentDates({ starts_on: '2026-12-01', ends_on: '2026-12-06' }, '2026-12-06')).toBe('From 2026-12-01 · Last class today');
  });
});
