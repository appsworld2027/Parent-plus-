// S-33 database leg (independent oracle). Requirement: pack row S-33 and prototype v4 view `unwell`:
// "every class left today cancels in one action with a reason; no health reason is shared; notices await the coach's send".
// Prototype todays(): date = today, status Scheduled, no attendance saved. Reason stored: "Coach unavailable" (never a health word).
import { describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { A, C, U, classDb } from './_s33-s34-fixture';

describe('S-33 database leg', () => {
  const m = classDb();
  const HEALTH = /unwell|\bill\b|illness|sick|fever|health|doctor|hospital|medic|covid|cough|injur|surgery|migraine|flu\b/i;

  it('S-33 D1 one class can be cancelled with a reason; an already cancelled class is refused and keeps its first reason', async () => {
    await m.cancel(C.c1, 'Coach unavailable');
    expect(await m.classRow(C.c1)).toEqual({ status: 'cancelled', cancel_reason: 'Coach unavailable' });
    expect(await m.accepted('select public.cancel_class($1,$2)', [C.cancelled, 'Another reason'])).toBe(false);
    expect(await m.classRow(C.cancelled)).toEqual({ status: 'cancelled', cancel_reason: 'Venue closed' });
  });
  it('S-33 D2 a reason is required (blank and 2 characters refused) and another academy owner cannot cancel', async () => {
    for (const r of ['', '   ', 'ab']) expect(await m.accepted('select public.cancel_class($1,$2)', [C.c2, r])).toBe(false);
    await m.as(U.otherCoach);
    expect(await m.accepted('select public.cancel_class($1,$2)', [C.c2, 'Not mine'])).toBe(false);
    await m.as(U.coach);
    expect((await m.classRow(C.c2)).status).toBe('scheduled');
  });
  it('S-33 D3 the day has exactly three classes left (the finished, cancelled and tomorrow classes are not among them)', async () => {
    const left = await m.rows<{ id: string }>(`select id from public.class_sessions where academy_id=$1 and starts_at::date='2026-12-05' and status='scheduled' and attendance_revision=0 order by starts_at`, [A.academy]);
    expect(left.map(r => r.id)).toEqual([C.c1, C.c2, C.c3]);
  });
  blocked('P42', 'S-33 D4 one database action cancels every class left today for the academy at once (a function for the whole day exists)', async () => {
    const fns = await m.rows<{ proname: string }>(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname ~* '(cancel.*(today|day|remaining|classes)|unwell|cannot_teach)' order by 1`);
    expect(fns.map(f => f.proname), 'no single database call cancels all remaining classes of a day: the app loops cancel_class one class at a time, so a failure part-way leaves some cancelled and some not').not.toEqual([]);
  }, 'V1');
  blocked('P42', 'S-33 D5 a class whose attendance is already saved cannot be cancelled (prototype: "Attendance exists. This class cannot be cancelled.")', async () => {
    expect(await m.accepted('select public.cancel_class($1,$2)', [C.done, 'Coach unavailable'])).toBe(false);
    expect((await m.classRow(C.done)).status).toBe('scheduled');
  }, 'V1');
  blocked('P42', 'S-33 D6 the family-facing notice state is stored: a class change keeps "families not told yet" until the coach sends it', async () => {
    const cols = await m.rows<{ table_name: string; column_name: string }>(`select table_name, column_name from information_schema.columns where table_schema='public' and (column_name ~* 'notice' or table_name ~* 'notice')`);
    expect(cols, 'no table or column records whether the family notice was sent, so "not yet sent" cannot be shown or survive a reload').not.toEqual([]);
  }, 'V1');
  it('S-33 D7 a reason typed for the whole-day cancel is stored without any health wording when the coach uses the prototype wording', async () => {
    await m.cancel(C.c3, 'Coach unavailable');
    expect((await m.classRow(C.c3)).cancel_reason).not.toMatch(HEALTH);
  });
});
