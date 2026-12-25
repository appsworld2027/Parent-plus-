// The one rule behind the earlier screens' doors (QA-DEF-13782, 13783, 13786, 13788, 13789, 13771): a message about a new change has a key of its own, and one found under another change never counts as sent.
// The database is stood in for by the rules of 202612251800 and 202612252200; those are tested on Postgres in v6-tell-class-families-candidate.test.ts.
import { beforeEach, expect, test, vi } from 'vitest';
const db = vi.hoisted(() => ({ said: [] as { key: string; batch: string; message: string }[], cls: {} as Record<string, { batch: string; status: string; at: string; state: string }>, connected: 2, lose: [] as string[], oneStep: true, pushes: 0 }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => { db.pushes++; } }));
vi.mock('../src/auth/client', () => ({ supabase: {
  rpc: async (name: string, a: any) => {
    const no = (code: string) => ({ data: null, error: { code } }), store = (batch: string) => { const duplicate = db.said.some(m => m.key === a.key_in); if (!duplicate) db.said.push({ key: a.key_in, batch, message: a.message }); return duplicate; };
    const answer = (data: unknown) => (db.lose[0] === name ? (db.lose.shift(), { data: null, error: { message: 'Failed to fetch' } }) : { data, error: null });
    if (name === 'mark_class_notice_sent') { const c = db.cls[a.target_session]; if (c.state === 'not_sent') c.state = 'sent'; return answer(true); }
    if (name === 'send_batch_announcement') return answer([{ duplicate: store(a.target_batch), recipients: db.connected }]);
    if (name !== 'tell_class_families' || !db.oneStep) return no('PGRST202');
    const c = db.cls[a.target_session], same = c.status === a.became && c.at === a.begins, old = db.said.findIndex(m => m.key === a.key_in);
    if (old < 0 && !same) return no('P0409'); if (old < 0 && c.state === 'sent') return answer([{ duplicate: true, recipients: null, told: true }]);
    const told = same && db.connected > 0 && (old < 0 || !db.said.slice(old + 1).some(m => m.batch === c.batch)), duplicate = store(c.batch); if (told && c.state === 'not_sent') c.state = 'sent'; return answer([{ duplicate, recipients: db.connected, told }]);
  },
  from: () => ({ select: () => ({ eq: (_: string, id: string) => ({ single: async () => { const c = db.cls[id]; return { data: { status: c.status, starts_at: c.at, ends_at: c.at, notice_state: c.state }, error: null }; } }) }) }),
} }));
import { tellChange } from '../src/classes/tell';
import { seen } from '../src/v6/shell/seen';
const now = (...ids: string[]) => ids.map(id => ({ id, status: db.cls[id].status as 'cancelled', starts_at: db.cls[id].at }));
const words = () => db.said.map(m => m.message);
beforeEach(() => { seen.forget(); Object.assign(db, { said: [], connected: 2, lose: [], oneStep: true, pushes: 0, cls: { s1: { batch: 'b1', status: 'cancelled', at: '2026-12-26T08:00:00Z', state: 'not_sent' }, s2: { batch: 'b1', status: 'cancelled', at: '2026-12-26T10:00:00Z', state: 'not_sent' } } }); });

test.each([true, false])('two classes of a batch: one message, one push, both marked (one step: %s)', async oneStep => { db.oneStep = oneStep; expect(await tellChange('b1', now('s1', 's2'), 'Off', 'k1')).toBe(2); expect(words()).toEqual(['Off']); expect(db.pushes).toBe(1); expect([db.cls.s1.state, db.cls.s2.state]).toEqual(['sent', 'sent']); });
test('cancelled, on again, cancelled again with the same words: families read it last', async () => {
  await tellChange('b1', now('s1'), 'Off', 'k1'); Object.assign(db.cls.s1, { status: 'scheduled', state: 'not_sent' }); await tellChange('b1', now('s1'), 'On again', 'k2'); Object.assign(db.cls.s1, { status: 'cancelled', state: 'not_sent' });
  expect(await tellChange('b1', now('s1'), 'Off', 'k3')).toBe(2); expect(words()).toEqual(['Off', 'On again', 'Off']); expect(db.cls.s1.state).toBe('sent');
});
test('the same after a first message that got no answer: what was sent then does not count for now', async () => {
  db.lose = ['tell_class_families', 'tell_class_families']; const read = db.cls.s1; await tellChange('b1', now('s1'), 'Off', 'k1').catch(() => undefined); Object.assign(read, { status: 'scheduled', state: 'not_sent' }); db.lose = []; await tellChange('b1', now('s1'), 'On again', 'k2');
  Object.assign(read, { status: 'cancelled', state: 'not_sent' }); await tellChange('b1', now('s1'), 'Off', 'k3'); expect(words().at(-1)).toBe('Off'); expect(read.state).toBe('sent');
});
test('moved, moved back and moved again to the same hour: each is told, also where the class still says "sent" from before', async () => {
  Object.assign(db.cls.s1, { status: 'scheduled', state: 'sent' }); for (const [at, message, key] of [['16', 'Now 4 PM', 'k1'], ['14', 'Now 2 PM', 'k2'], ['16', 'Now 4 PM', 'k3']]) { db.cls.s1.at = at; expect(await tellChange('b1', now('s1'), message, key, true)).toBe(2); }
  expect(words()).toEqual(['Now 4 PM', 'Now 2 PM', 'Now 4 PM']);
});
test('moved while the class still says "sent" from before, and every answer gets lost: the new time is stored all the same, never only called told (P306 on #889)', async () => {
  Object.assign(db.cls.s1, { status: 'scheduled', state: 'sent', at: '16' }); db.lose = ['tell_class_families', 'tell_class_families', 'tell_class_families'];
  expect(await tellChange('b1', now('s1'), 'Now 4 PM', 'k1', true).catch(() => 'thrown')).toBe(2); expect(words()).toEqual(['Now 4 PM']);
});
test('told by another phone meanwhile: not a second time', async () => { db.said.push({ key: 'other', batch: 'b1', message: 'Off' }); db.cls.s1.state = 'sent'; expect(await tellChange('b1', now('s1'), 'Off', 'k1')).toBeNull(); expect(words()).toEqual(['Off']); });
test('nobody is connected: 0, and no class counts as told', async () => { db.connected = 0; expect(await tellChange('b1', now('s1', 's2'), 'Off', 'k1')).toBe(0); expect([db.cls.s1.state, db.cls.s2.state]).toEqual(['not_sent', 'not_sent']); expect(db.pushes).toBe(0); });
test('an answer lost, and pressed again: one message, every class marked', async () => {
  db.lose = ['tell_class_families']; expect(await tellChange('b1', now('s1', 's2'), 'Off', 'k1')).toBe(2); expect(words()).toEqual(['Off']); expect([db.cls.s1.state, db.cls.s2.state]).toEqual(['sent', 'sent']);
});
test('a refusal is thrown, nothing is marked', async () => { const c = now('s1'); db.cls.s1.status = 'scheduled'; await expect(tellChange('b1', c, 'Off', 'k1')).rejects.toMatchObject({ code: 'P0409' }); expect(words()).toEqual([]); });
