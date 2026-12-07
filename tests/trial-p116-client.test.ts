// P116: G6 finding F6 (the app orders the waitlist like the database) and QA-DEF-5901 (clear enrol and decide messages).
import { describe, expect, it } from 'vitest';
import { decideTrial, enrolTrialChild, waitlistPosition, type TrialRow } from '../src/trials/rules';
import { nextWaitlisted } from '../src/trials/seats';

const row = (id: string, created: string, waitlisted: string | null): TrialRow => ({ id, batch_id: 'b', child_name: `Fictional ${id}`, guardian_phone: null, note: null, status: 'waitlisted', decision_note: null, created_at: created, waitlisted_at: waitlisted });
const refusing = (message: string, code = '22023') => ({ rpc: async () => ({ data: null, error: { message, code } }) });

describe('F6 waitlist order follows waitlisted_at, like the database', () => {
  // A was created first but joined the waitlist later than B (it was a plain request for a while).
  const rows = [row('A', '2026-12-01T00:00:00Z', '2026-12-05T00:00:00Z'), row('B', '2026-12-02T00:00:00Z', '2026-12-03T00:00:00Z')];
  it('the family that joined the waitlist first is number 1', () => {
    expect(waitlistPosition(rows, 'B')).toBe(1); expect(waitlistPosition(rows, 'A')).toBe(2);
  });
  it('the seat offer goes to the same family the position says is first', () => {
    expect(nextWaitlisted(rows, new Date('2026-12-07T00:00:00Z'))?.id).toBe('B');
  });
  it('rows without waitlisted_at fall back to created_at', () => {
    const old = [row('X', '2026-12-02T00:00:00Z', null), row('Y', '2026-12-01T00:00:00Z', null)];
    expect(waitlistPosition(old, 'Y')).toBe(1);
  });
});

describe('QA-DEF-5901 clear messages', () => {
  it('shows the seat refusal as it is', async () => {
    expect(await enrolTrialChild(refusing('No seat is free in this batch'), 'r', '')).toEqual({ ok: false, reason: 'No seat is free in this batch. Raise the batch size or ask the family to wait.' });
  });
  it('an unexpected database error says nothing was enrolled and what to do, not a guess about the cause', async () => {
    const r = await enrolTrialChild(refusing('integer out of range', '22003'), 'r', '');
    expect(r.ok).toBe(false);
    const reason = (r as { reason: string }).reason;
    expect(reason).not.toMatch(/integer|range|22003/);
    expect(reason).not.toContain('It may already be enrolled');
    expect(reason).toMatch(/Nobody was enrolled/);
  });
  it('accepting out of waitlist order explains the rule', async () => {
    expect(await decideTrial(refusing('The oldest waiting family is offered first'), 'r', 'accepted', '')).toEqual({ ok: false, reason: 'The family waiting longest is offered a place first.' });
    expect(await decideTrial(refusing('Another family already has an open offer. Wait for their reply'), 'r', 'accepted', '')).toEqual({ ok: false, reason: 'Another family has an open seat offer. Wait for their reply first.' });
  });
});
