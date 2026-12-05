// Behaviour of the whole-day cancel and the stored notice state (P59, candidate 202612051820). Fictional data, disposable database.
import { describe, expect, it } from 'vitest';
import { A, C, U, classDb } from './_s33-s34-fixture';

describe('whole-day cancel and notice state', () => {
  const m = classDb();
  it('cancels every class still left on the day in one call, skips the saved and the already cancelled one, stores a neutral reason and "not sent"', async () => {
    // Classes that already ended are never cancelled (the rule is "left today"), so the expected set depends on the clock.
    const ahead = (await m.rows<{ id: string }>(`select id from public.class_sessions where id = any($1::uuid[]) and ends_at > now()`, [[C.c1, C.c2, C.c3]])).map(r => r.id);
    const n = (await m.one<{ n: number }>(`select public.cancel_classes_for_day($1,'2026-12-05') as n`, [A.academy])).n;
    expect(n).toBe(ahead.length);
    for (const c of [C.c1, C.c2, C.c3]) expect(await m.one(`select status, cancel_reason, notice_state from public.class_sessions where id=$1`, [c])).toEqual(ahead.includes(c) ? { status: 'cancelled', cancel_reason: 'Coach unavailable', notice_state: 'not_sent' } : { status: 'scheduled', cancel_reason: null, notice_state: 'none' });
    expect((await m.classRow(C.done)).status).toBe('scheduled'); expect((await m.classRow(C.tomorrow)).status).toBe('scheduled');
    expect((await m.one<{ n: number }>(`select public.cancel_classes_for_day($1,'2026-12-05') as n`, [A.academy])).n).toBe(0);
  });
  it('another academy owner and a parent cannot cancel the day', async () => {
    for (const u of [U.otherCoach, U.parent]) { await m.as(u); expect(await m.accepted(`select public.cancel_classes_for_day($1,'2026-12-05')`, [A.academy])).toBe(false); }
    await m.as(U.coach); expect((await m.classRow(C.c1)).status).toBe('scheduled');
  });
  it('a single cancel leaves the notice "not sent"; telling families flips it once and a second call changes nothing; a restore clears it', async () => {
    await m.cancel(C.c1, 'Heavy rain');
    expect((await m.one(`select notice_state from public.class_sessions where id=$1`, [C.c1])).notice_state).toBe('not_sent');
    expect((await m.one<{ r: boolean }>('select public.mark_class_notice_sent($1) as r', [C.c1])).r).toBe(true);
    const at = (await m.one<{ t: string }>('select notice_sent_at::text t from public.class_sessions where id=$1', [C.c1])).t;
    expect((await m.one<{ r: boolean }>('select public.mark_class_notice_sent($1) as r', [C.c1])).r).toBe(false);
    expect((await m.one<{ t: string }>('select notice_sent_at::text t from public.class_sessions where id=$1', [C.c1])).t).toBe(at);
    await m.save(C.c1, A.b1, '2026-12-05', 10, 'scheduled');
    expect(await m.one(`select notice_state, notice_sent_at from public.class_sessions where id=$1`, [C.c1])).toEqual({ notice_state: 'none', notice_sent_at: null });
  });
  it('another owner cannot flip the notice state of a cancelled class', async () => {
    await m.cancel(C.c2, 'Heavy rain'); await m.as(U.otherCoach);
    expect(await m.accepted('select public.mark_class_notice_sent($1)', [C.c2])).toBe(true); // runs but changes no row
    await m.as(U.coach); expect((await m.one(`select notice_state from public.class_sessions where id=$1`, [C.c2])).notice_state).toBe('not_sent');
  });
});
