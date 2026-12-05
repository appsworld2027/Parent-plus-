// S-34 database leg (independent oracle). Requirement: pack row S-34 and prototype v4 view `class`:
// "Heavy rain cancels a class: status Cancelled, notice not yet sent until sent in app once; restore creates no duplicate."
import { describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { A, C, U, classDb } from './_s33-s34-fixture';

describe('S-34 database leg', () => {
  const m = classDb();
  const count = async () => Number((await m.one(`select count(*)::int n from public.class_sessions where academy_id=$1`, [A.academy])).n);

  it('S-34 D1 cancel for heavy rain stores status Cancelled and the reason; restore returns to Scheduled, clears the reason and creates no second class', async () => {
    const before = await count();
    await m.cancel(C.c1, 'Heavy rain');
    expect(await m.classRow(C.c1)).toEqual({ status: 'cancelled', cancel_reason: 'Heavy rain' });
    await m.save(C.c1, A.b1, '2026-12-05', 10, 'scheduled');
    expect(await m.classRow(C.c1)).toEqual({ status: 'scheduled', cancel_reason: null });
    expect(await count()).toBe(before);
  });
  it('S-34 D2 cancel, restore, cancel again and restore again keep one row for the class (no duplicates, same id)', async () => {
    const before = await count();
    for (let i = 0; i < 2; i++) { await m.cancel(C.c2, 'Heavy rain'); await m.save(C.c2, A.b2, '2026-12-05', 14, 'scheduled'); }
    expect(await count()).toBe(before);
    expect(Number((await m.one('select count(*)::int n from public.class_sessions where id=$1', [C.c2])).n)).toBe(1);
  });
  it('S-34 D3 cancelling twice is refused so one cancel stays one cancel; the plain class save cannot cancel without a reason', async () => {
    await m.cancel(C.c1, 'Heavy rain');
    expect(await m.accepted('select public.cancel_class($1,$2)', [C.c1, 'Heavy rain'])).toBe(false);
    expect(await m.accepted('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [A.academy, C.c3, A.b3, '2026-12-05T17:00:00Z', '2026-12-05T18:00:00Z', 'Room 1', 'cancelled'])).toBe(false);
    expect((await m.classRow(C.c3)).status).toBe('scheduled');
  });
  it('S-34 D4 another academy owner and a parent cannot cancel or restore the class', async () => {
    await m.cancel(C.c1, 'Heavy rain');
    for (const u of [U.otherCoach, U.parent]) {
      await m.as(u);
      expect(await m.accepted('select public.cancel_class($1,$2)', [C.c2, 'Not mine'])).toBe(false);
      expect(await m.accepted('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [A.academy, C.c1, A.b1, '2026-12-05T10:00:00Z', '2026-12-05T11:00:00Z', 'Room 1', 'scheduled'])).toBe(false);
    }
    await m.as(U.coach);
    expect((await m.classRow(C.c1)).status).toBe('cancelled');
    expect((await m.classRow(C.c2)).status).toBe('scheduled');
  });
  blocked('P42', 'S-34 D5 a cancel leaves the family notice as "not yet sent" in the database, and sending it once flips that state once (second send changes nothing)', async () => {
    await m.cancel(C.c1, 'Heavy rain');
    const state = await m.rows<{ table_name: string; column_name: string }>(`select table_name, column_name from information_schema.columns where table_schema='public' and (column_name ~* 'notice' or table_name ~* 'notice')`);
    expect(state, 'no database field holds the notice state of a cancelled class').not.toEqual([]);
  }, 'V1');
});
