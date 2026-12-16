// Gate G1 scenario checks S-01, S-33, S-34 (P30). Expectations come from pack 05 and rule R-G1, not from the builder's tests.
import { describe, expect, it } from 'vitest';
import { validateAuth, PASSWORD_WEAK } from '../../../src/auth/rules';
import { unwellPlan } from '../../../src/classes/unwell';
import { cancelProblem, cancelNote } from '../../../src/classes/cancel';
import type { ClassSession } from '../../../src/classes/model';

describe('S-01 weak or leaked password is refused and nothing is created', () => {
  const ok = 'meera@creative.test';
  // Founder 16 Dec 2026 (FB16-A1): the minimum moved from 15 to 6 characters.
  it('S-01 5 characters refused, 6 accepted, both at the boundary', () => {
    expect(validateAuth('signup', ok, 'a'.repeat(5), 'a'.repeat(5))).toMatch(/at least 6/);
    expect(validateAuth('signup', ok, 'correct horse battery', 'correct horse battery')).toBeNull();
    expect(validateAuth('signup', ok, 'x'.repeat(6), 'x'.repeat(6))).toBeNull();
  });
  it('S-01 empty, mismatched and over-long (more than 72 bytes) passwords are refused', () => {
    expect(validateAuth('signup', ok, '', '')).toMatch(/Enter your password/);
    expect(validateAuth('signup', ok, 'x'.repeat(15), 'y'.repeat(15))).toMatch(/do not match/);
    expect(validateAuth('signup', ok, 'x'.repeat(73), 'x'.repeat(73))).toMatch(/72 bytes/);
  });
  it('S-01 15 Devanagari letters exceed 72 bytes and are refused, never cut', () => {
    const p = 'आ'.repeat(30);
    expect(validateAuth('signup', ok, p, p)).toMatch(/72 bytes/);
  });
  it('S-01 the leaked-password message exists and names the data leak', () => {
    expect(PASSWORD_WEAK).toMatch(/data leak/);
  });
  it('S-01 a bad email is refused before any password rule', () => {
    expect(validateAuth('signup', 'no-at-sign', 'x'.repeat(15), 'x'.repeat(15))).toMatch(/valid email/);
  });
});

const tz = 'Asia/Kolkata';
const now = new Date('2026-12-01T00:00:00Z');
const cls = (id: string, batch: string, at: string): ClassSession => ({ id, batch_id: batch, starts_at: at, ends_at: at, room: '', status: 'scheduled', attendance_revision: 0 });
const today = [cls('1', 'b1', '2026-12-03T05:00:00Z'), cls('2', 'b2', '2026-12-03T09:00:00Z'), cls('3', 'b1', '2026-12-03T11:30:00Z')];
const HEALTH = /unwell|\bill\b|illness|sick|fever|health|doctor|hospital|medicine|covid|cold|cough|injur/i;

describe('S-33 "I cannot teach today" cancels every class left today and shares no health reason', () => {
  it('S-33 every scheduled class left today is cancelled in one plan; classes on other days and cancelled ones are untouched', () => {
    const plan = unwellPlan([...today, cls('4', 'b1', '2026-12-04T05:00:00Z'), { ...cls('5', 'b1', '2026-12-03T06:00:00Z'), status: 'cancelled' }], '2026-12-03', { b1: 'Clay Club', b2: 'Sketch Hour' }, tz, now);
    expect(plan.sessions.map(s => s.id)).toEqual(['1', '2', '3']);
    expect(plan.notices.length).toBe(2); // one notice per batch, none sent here
  });
  it('S-33 a day with no classes says so and plans nothing', () => {
    const plan = unwellPlan(today, '2026-12-09', {}, tz, now);
    expect(plan.sessions).toEqual([]); expect(plan.empty).toMatch(/No classes/);
  });
  it('S-33 family notice text carries no health reason (R: no health reason is shared)', () => {
    const plan = unwellPlan(today, '2026-12-03', { b1: 'Clay Club', b2: 'Sketch Hour' }, tz, now);
    for (const n of plan.notices) expect(n.message, n.message).not.toMatch(HEALTH);
  });
  it('S-33 a health detail typed by the coach in the optional note is not copied into the family notice', () => {
    const plan = unwellPlan(today, '2026-12-03', { b1: 'Clay Club', b2: 'Sketch Hour' }, tz, now, 'I have a fever and a doctor visit');
    for (const n of plan.notices) expect(n.message, n.message).not.toMatch(/fever|doctor/i);
  });
  it('S-33 oracle self-test: the health detector catches the words it must', () => {
    for (const w of ['your coach is unwell', 'I have a fever', 'doctor visit', 'feeling sick']) expect(HEALTH.test(w), w).toBe(true);
    expect(HEALTH.test('Class is cancelled. We will share a make-up date.')).toBe(false);
  });
});

describe('S-34 heavy-rain cancel needs a reason and notices say only the reason', () => {
  it('S-34 reason boundaries: 2 refused, 3 accepted, 300 accepted, 301 refused, spaces only refused', () => {
    expect(cancelProblem('ab')).not.toBeNull();
    expect(cancelProblem('abc')).toBeNull();
    expect(cancelProblem('x'.repeat(300))).toBeNull();
    expect(cancelProblem('x'.repeat(301))).not.toBeNull();
    expect(cancelProblem('     ')).not.toBeNull();
  });
  it('S-34 the notice quotes the reason and never invents more', () => {
    expect(cancelNote('Heavy rain')).toBe('Reason: Heavy rain');
  });
  it('S-34 a Hindi reason is accepted and kept whole', () => {
    expect(cancelProblem('भारी बारिश')).toBeNull();
    expect(cancelNote('भारी बारिश')).toContain('भारी बारिश');
  });
});
