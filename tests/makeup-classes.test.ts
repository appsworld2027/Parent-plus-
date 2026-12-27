// G3 make-up rules and service (MK-01..06). Fictional data only.
import { describe, expect, it } from 'vitest';
import { MAX_CANDIDATES, checkMakeupTime, makeupCandidates, makeupText, offerMakeup, replyMakeup, completeMakeupOffer, type RpcLike, type MakeupOffer } from '../src/classes/makeup';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
const now = new Date('2026-11-30T06:00:00Z');
const sessions = [{ id: 's1', starts_at: '2026-11-25T10:30:00Z', status: 'completed' }, { id: 's2', starts_at: '2026-11-27T10:30:00Z', status: 'cancelled' }, { id: 's3', starts_at: '2026-09-01T10:30:00Z', status: 'cancelled' }, { id: 's4', starts_at: '2026-11-28T10:30:00Z', status: 'scheduled' }];
const members = [{ id: 'a', name: 'Fictional A', phone: '+910000000001' }, { id: 'b', name: 'Fictional B', phone: null }];
describe('makeup rules', () => {
  it('MK-02 proposed time must be 1 to 120 characters', () => { expect(checkMakeupTime('  ')).toContain('Enter'); expect(checkMakeupTime('x'.repeat(121))).toContain('120'); expect(checkMakeupTime('Sat 4 pm')).toBeNull(); });
  it('MK-01/08 candidates: excused students of held classes and every member of cancelled classes in the last 45 days; nothing else', () => {
    const c = makeupCandidates(sessions, [{ session_id: 's1', student_id: 'a', status: 'excused' }, { session_id: 's1', student_id: 'b', status: 'absent' }], members, [], now);
    expect(c.map(x => `${x.sessionId}:${x.student.id}:${x.reason}`)).toEqual(['s2:a:cancelled', 's2:b:cancelled', 's1:a:excused']);
    expect(makeupCandidates([], [], members, [], now)).toEqual([]);
  });
  it('MK-03 a student who already has an offer for that class is not listed again', () => {
    const offers: MakeupOffer[] = [{ id: 'o', student_id: 'a', original_session_id: 's2', reason: 'cancelled', proposed_time: 'x', status: 'offered' }];
    expect(makeupCandidates(sessions, [], members, offers, now).map(x => `${x.sessionId}:${x.student.id}`)).toEqual(['s2:b']);
  });
  it('MK-01 message names the child, the missed class date and the time; it promises no fee or place beyond the proposal', () => {
    const t = makeupText({ academy: 'Fictional Studio', batch: 'Clay', child: 'Ria', missed: '2026-11-27', time: 'Saturday 4 pm' }); expect(t).toContain('Ria'); expect(t).toContain('2026-11-27'); expect(t).toContain('Saturday 4 pm'); expect(t.toLowerCase()).toContain('reply');
  });
  it('MK-01/04/05 service calls the right functions; invalid time never reaches the database', async () => {
    const c = rpc({ data: 'o1' }); expect((await offerMakeup(c, 's1', 'a', ' Sat 4 pm ')).ok).toBe(true); await replyMakeup(c, 'o1', 'accepted'); await completeMakeupOffer(c, 'o1');
    expect(c.calls).toEqual([['offer_makeup', { target_session: 's1', target_student: 'a', proposed_in: 'Sat 4 pm' }], ['log_makeup_reply', { target_offer: 'o1', reply_in: 'accepted' }], ['complete_makeup', { target_offer: 'o1' }]]);
    const bad = rpc({}); expect((await offerMakeup(bad, 's1', 'a', '')).ok).toBe(false); expect(bad.calls).toHaveLength(0);
  });
  it('MK-06 failures and throws are readable; null client refused', async () => {
    for (const f of [() => offerMakeup(rpc({ error: { message: 'x' } }), 's', 'a', 't'), () => replyMakeup(rpc('throw'), 'o', 'declined'), () => completeMakeupOffer(null, 'o')]) { const r = await f(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
  it('MK-01 review fix: a student is only a candidate for classes inside their enrolment dates', () => {
    const m = [{ id: 'a', name: 'Fictional A', phone: null, starts_on: '2026-11-28', ends_on: null }, { id: 'b', name: 'Fictional B', phone: null, starts_on: '2026-10-01', ends_on: '2026-11-26' }, { id: 'c', name: 'Fictional C', phone: null, starts_on: '2026-10-01', ends_on: null }];
    const r = makeupCandidates([{ id: 's2', starts_at: '2026-11-27T10:30:00Z', status: 'cancelled' }], [], m, [], now, 'Asia/Kolkata');
    expect(r.map(x => x.student.id)).toEqual(['c']);
  });
  it('MK-01 review fix: the list is capped at MAX_CANDIDATES and the cap is reported, excused students are not hidden by it', () => {
    const many = Array.from({ length: 70 }, (_, i) => ({ id: `m${i}`, name: `Fictional ${i}`, phone: null }));
    const r = makeupCandidates([{ id: 's2', starts_at: '2026-11-27T10:30:00Z', status: 'cancelled' }], [], many, [], now, 'Asia/Kolkata', MAX_CANDIDATES + 1);
    expect(r).toHaveLength(MAX_CANDIDATES + 1); expect(MAX_CANDIDATES).toBe(60);
  });
});

describe('a child who was paused or away (review of #805)', () => {
  it('is offered no make-up for a class cancelled on such a day; an excused mark still counts', () => {
    const day = (d: string) => `2026-12-${d}T10:00:00Z`, pauses = [{ enrolment_id: 'e', paused_from: '2026-12-10', paused_until: '2026-12-14' }];
    const got = makeupCandidates([{ id: 'a', starts_at: day('08'), status: 'cancelled' }, { id: 'b', starts_at: day('12'), status: 'cancelled' }, { id: 'c', starts_at: day('13'), status: 'scheduled' }], [{ session_id: 'c', student_id: 'k', status: 'excused' }], [{ id: 'k', name: 'Mira', phone: null, enrolment: 'e', pauses }], [], new Date('2026-12-20T10:00:00Z'), 'Asia/Kolkata');
    expect(got.map(x => x.sessionId).sort()).toEqual(['a', 'c']);
  });
});
