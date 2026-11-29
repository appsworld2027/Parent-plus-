// P5-5 instructor on batch and class (gaps 3.1-F1, 4.1-F1, 5.1-F1). Scenarios INS-APP-*.
import { describe, expect, it } from 'vitest';
import { instructorFor, instructorProblem, instructorLine, INSTRUCTOR_MAX } from '../src/classes/instructor';
import { validateBatch } from '../src/roster/model';

describe('instructor rules', () => {
  it('INS-APP-01 a class override wins over the batch instructor; blank override falls back to the batch', () => {
    expect(instructorFor({ instructor: 'Guest Ravi' }, { instructor: 'Coach Meera' })).toBe('Guest Ravi');
    expect(instructorFor({ instructor: '  ' }, { instructor: 'Coach Meera' })).toBe('Coach Meera');
    expect(instructorFor({ instructor: null }, { instructor: 'Coach Meera' })).toBe('Coach Meera');
  });
  it('INS-APP-02 nothing set anywhere (or an older database without the column) gives an empty name, never "undefined"', () => {
    expect(instructorFor({}, {})).toBe(''); expect(instructorFor({ instructor: null }, undefined)).toBe('');
    expect(instructorLine('')).toBeNull(); expect(instructorLine('Coach Meera')).toBe('Instructor: Coach Meera');
  });
  it('INS-APP-03 up to 100 characters are accepted, 101 are refused', () => {
    expect(INSTRUCTOR_MAX).toBe(100); expect(instructorProblem('x'.repeat(100))).toBeNull(); expect(instructorProblem(' ' + 'x'.repeat(100) + ' ')).toBeNull();
    expect(instructorProblem('x'.repeat(101))).toContain('100');
  });
  it('INS-APP-04 the batch form refuses an over-long instructor and accepts a normal one', () => {
    const base = { id: 'b', name: 'Clay', room: '', fee: '' };
    expect(validateBatch({ ...base, instructor: 'x'.repeat(101) }, [])).toContain('100'); expect(validateBatch({ ...base, instructor: 'Coach Meera' }, [])).toBeNull(); expect(validateBatch(base, [])).toBeNull();
  });
});
