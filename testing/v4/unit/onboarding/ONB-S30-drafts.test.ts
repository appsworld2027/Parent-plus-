// ONB-S30 (not separately approved, AI-drafted): wizard draft auto-save. Fake clock and in-memory storage; fictional data.
import { describe, expect, it } from 'vitest';
import { DRAFT_TTL_MS, createOnboardingDrafts, type DraftStorage } from '../../../../src/onboarding/drafts';

const memory = () => { const data = new Map<string, string>(); const s: DraftStorage & { data: Map<string, string> } = { data, getItem: async k => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); }, removeItem: async k => { data.delete(k); } }; return s; };
const clock = (t = 1_700_000_000_000) => { const c = { t, now: () => c.t }; return c; };
const H = 3_600_000, M = 60_000;
const values = { owner: 'Priya Rao', callName: '', expertise: ['drawing'], otherSubject: '', iso: 'IN', phone: '98765 43210', academy: "Priya's Drawing Classes" };

describe('ONB-S30 drafts', () => {
  it('ttl is 24 hours', () => { expect(DRAFT_TTL_MS).toBe(24 * H); });
  it('a refresh (new store over the same storage) keeps the values and step', async () => {
    const st = memory(), c = clock(); await createOnboardingDrafts(st, c.now).save('u1', 2, values);
    expect(await createOnboardingDrafts(st, c.now).load('u1')).toEqual({ step: 2, values, savedAt: c.t });
  });
  it('is scoped to the user: another user sees nothing', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now); await d.save('u1', 1, values);
    expect(await d.load('u2')).toBeNull(); expect(await d.load('u1')).not.toBeNull();
    expect([...st.data.keys()].every(k => !k.includes('u2'))).toBe(true);
  });
  it('keeps a draft aged 23 h 59 m and discards (and removes) one aged 24 h 1 m, and exactly 24 h', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now); await d.save('u1', 1, values);
    c.t += 24 * H - M; expect(await d.load('u1')).not.toBeNull();
    c.t += 2 * M; expect(await d.load('u1')).toBeNull();
    expect([...st.data.keys()].filter(k => k.includes('u1') && !k.includes('index'))).toEqual([]);
    await d.save('u1', 1, values); c.t += 24 * H; expect(await d.load('u1')).toBeNull();
  });
  it('saving again extends the window (expiry counts from the last save)', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now); await d.save('u1', 1, values); c.t += 20 * H; await d.save('u1', 2, values); c.t += 20 * H;
    expect(await d.load('u1')).toMatchObject({ step: 2 });
  });
  it('clear() removes one user; clearAll() (sign-out) removes everyone on this device', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now); await d.save('u1', 1, values); await d.save('u2', 1, values);
    await d.clear('u1'); expect(await d.load('u1')).toBeNull(); expect(await d.load('u2')).not.toBeNull();
    await d.clearAll(); expect(await d.load('u2')).toBeNull(); expect(st.data.size).toBe(0);
  });
  it('never stores a password or other secret, at any depth', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now);
    await d.save('u1', 1, { ...values, password: 'hunter2', Password2: 'x', confirmPassword: 'x', passcode: '1', otp: '123456', nested: { secret: 's', ok: 'y', password: 'z' } } as never);
    const raw = [...st.data.values()].join('|'); for (const bad of ['hunter2', '123456', '"secret"', 'password']) expect(raw.toLowerCase()).not.toContain(bad.toLowerCase());
    expect((await d.load('u1'))!.values).toMatchObject({ owner: 'Priya Rao', nested: { ok: 'y' } });
  });
  it('tolerates blocked storage everywhere without throwing', async () => {
    const boom = async () => { throw new Error('SecurityError'); };
    const d = createOnboardingDrafts({ getItem: boom, setItem: boom, removeItem: boom }, clock().now);
    expect(await d.save('u1', 1, values)).toBe(false); expect(await d.load('u1')).toBeNull(); await expect(d.clear('u1')).resolves.toBeUndefined(); await expect(d.clearAll()).resolves.toBeUndefined();
  });
  it('treats corrupt, wrong-version and future-dated data as no draft and removes it', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now); await d.save('u1', 1, values);
    const key = [...st.data.keys()].find(k => k.includes('u1'))!;
    for (const bad of ['{nope', '[]', JSON.stringify({ v: 9, savedAt: c.t, step: 1, values }), JSON.stringify({ v: 1, savedAt: c.t + H, step: 1, values }), JSON.stringify({ v: 1, savedAt: c.t, step: 'x', values }), JSON.stringify({ v: 1, savedAt: c.t, step: 1, values: 5 })]) {
      st.data.set(key, bad); expect(await d.load('u1')).toBeNull(); expect(st.data.has(key)).toBe(false);
    }
  });
  it('ignores empty user ids and oversized drafts', async () => {
    const st = memory(), d = createOnboardingDrafts(st, clock().now);
    expect(await d.save('', 1, values)).toBe(false); expect(await d.save('u1', 1, { owner: 'x'.repeat(100_000) })).toBe(false); expect(st.data.size).toBe(0);
    expect(await d.load('')).toBeNull();
  });
  it('a failed write leaves the earlier draft readable', async () => {
    const st = memory(), c = clock(), d = createOnboardingDrafts(st, c.now); await d.save('u1', 1, values);
    const failing = createOnboardingDrafts({ ...st, setItem: async () => { throw new Error('quota'); } }, c.now);
    expect(await failing.save('u1', 2, values)).toBe(false); expect(await d.load('u1')).toMatchObject({ step: 1 });
  });
  it('step is clamped to 1..3 and must be an integer', async () => {
    const d = createOnboardingDrafts(memory(), clock().now); expect(await d.save('u1', 0, values)).toBe(false); expect(await d.save('u1', 4, values)).toBe(false); expect(await d.save('u1', 1.5, values)).toBe(false); expect(await d.save('u1', 3, values)).toBe(true);
  });
});
