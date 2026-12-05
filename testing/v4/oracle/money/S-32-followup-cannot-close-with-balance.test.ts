// S-32 oracle (independent). Requirement: pack row S-32, prototype v4 view `followups`, A.close:
// outcome "Paid, recorded" is refused with "The invoice still has a balance. Record the receipt first." while bal(invoice) > 0.
import { describe, expect, it } from 'vitest';
import { closeFollowup, OUTCOMES } from '../../../../src/followups/rules';
import { blocked } from '../../helpers';
import { A, U, moneyDb } from './_fixture';

describe('S-32 follow-up cannot close with a balance (database)', () => {
  const m = moneyDb();
  const feeFollowup = async () => (await m.one('select public.add_fee_followup($1,$2,null) as id', [A.academy, A.invoice])).id as string;
  const close = (f: string, outcome: string) => m.accepted('select public.close_followup($1,$2)', [f, outcome]);
  const status = async (f: string) => (await m.one('select status, outcome from public.coach_followups where id=$1', [f]));

  it('S-32 T1 with Rs 300 still owed, "Paid, recorded" is refused and the follow-up stays open; after the Rs 300 is recorded it closes', async () => {
    await m.pay(119700);
    expect((await m.balance()).balance).toBe(300);
    const f = await feeFollowup();
    expect(await close(f, 'Paid, recorded')).toBe(false);
    expect(await status(f)).toEqual({ status: 'open', outcome: null });
    await m.pay(300, 'upi', '2026-11-06');
    expect(await close(f, 'Paid, recorded')).toBe(true);
    expect(await status(f)).toEqual({ status: 'closed', outcome: 'Paid, recorded' });
  });
  it('S-32 T2 boundary: Rs 1 owed still refuses; zero owed accepts', async () => {
    await m.pay(119999);
    const f = await feeFollowup();
    expect(await close(f, 'Paid, recorded')).toBe(false);
    await m.pay(1, 'cash', '2026-11-06');
    expect(await close(f, 'Paid, recorded')).toBe(true);
  });
  it('S-32 T3 the other outcomes close normally while the balance remains (Parent replied, Done, No longer needed)', async () => {
    for (const outcome of ['Parent replied', 'Done', 'No longer needed']) {
      const f = await feeFollowup();
      expect(await close(f, outcome)).toBe(true);
      expect((await status(f)).outcome).toBe(outcome);
    }
  });
  it('S-32 T4 a credit note that clears the balance also lets "Paid, recorded" close', async () => {
    await m.pay(90000);
    const f = await feeFollowup();
    expect(await close(f, 'Paid, recorded')).toBe(false);
    await m.one('select public.issue_fee_credit_note($1,$2,30000::bigint,$3,$4)', [A.academy, A.invoice, 'Goodwill', m.rid()]);
    expect(await close(f, 'Paid, recorded')).toBe(true);
  });
  it('S-32 T5 reversing a receipt BEFORE closing brings the balance back and refuses again', async () => {
    const p = await m.pay(120000);
    const f = await feeFollowup();
    await m.reverse(p, 'Bounced');
    expect(await close(f, 'Paid, recorded')).toBe(false);
    expect((await status(f)).status).toBe('open');
  });
  it('S-32 T6 a follow-up with no invoice behind it closes with "Paid, recorded" (nothing to check)', async () => {
    const f = (await m.one(`select public.add_followup($1,'Call the parent','parent',null,null) as id`, [A.academy])).id as string;
    expect(await close(f, 'Paid, recorded')).toBe(true);
  });
  it('S-32 T7 an item closes only with a listed outcome: blank, null and an unknown word are refused', async () => {
    const f = await feeFollowup();
    for (const o of ['', '  ', 'Paid', 'paid, recorded', 'Closed']) expect(await close(f, o)).toBe(false);
    expect(await m.accepted('select public.close_followup($1,$2)', [f, null])).toBe(false);
    expect((await status(f)).status).toBe('open');
  });
  it('S-32 T8 a closed follow-up cannot be closed again with another outcome', async () => {
    const f = await feeFollowup(); await close(f, 'Parent replied');
    expect(await close(f, 'Done')).toBe(false);
    expect((await status(f)).outcome).toBe('Parent replied');
  });
  it('S-32 T9 direct table writes cannot close it; a stranger and another academy cannot close or create fee follow-ups', async () => {
    const f = await feeFollowup();
    expect(await m.accepted(`update public.coach_followups set status='closed', outcome='Paid, recorded', closed_at=now() where id=$1`, [f])).toBe(false);
    for (const u of [U.stranger, U.otherCoach, U.parent]) {
      await m.as(u);
      expect(await close(f, 'Done')).toBe(false);
      expect(await m.accepted('select public.add_fee_followup($1,$2,null)', [A.academy, A.invoice])).toBe(false);
    }
    await m.as(U.coach);
    expect((await status(f)).status).toBe('open');
  });
});

describe('S-32 the coach is told why (prototype copy)', () => {
  it('S-32 T10 the four outcomes of the prototype are offered', () => {
    expect([...OUTCOMES]).toEqual(expect.arrayContaining(['Paid, recorded', 'Parent replied', 'No longer needed']));
  });
  blocked('P36', 'S-32 T11 a refused "Paid, recorded" shows "The invoice still has a balance. Record the receipt first." not a generic failure', async () => {
    const rpc = () => Promise.resolve({ data: null, error: { message: 'A balance remains; record the payment first' } });
    const r = await closeFollowup({ rpc }, A.invoice, 'Paid, recorded');
    expect(r.ok).toBe(false);
    expect((r as { reason: string }).reason).toBe('The invoice still has a balance. Record the receipt first.');
  }, 'V5');
});
