// QA-DEF-1101: the parts the app is fetched in (src/start). One fetch for everybody, kept, asked again after a failure; the rest comes by itself, one part after the other.
import { describe, expect, it, vi } from 'vitest';
import { MOVE_ON_MS, fetchAll, part, replacedBy } from '../src/start/part';

const settle = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
describe('a part of the app', () => {
  it('is fetched once, however many ask, and is there at once afterwards', async () => {
    const get = vi.fn(async () => 'screens'), p = part('p', get);
    expect(p.now()).toBeUndefined();
    expect(await Promise.all([p.load(), p.load()])).toEqual(['screens', 'screens']); await p.load();
    expect(get).toHaveBeenCalledTimes(1); expect(p.now()).toBe('screens');
  });
  it('is asked for again after a failure', async () => {
    const get = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('line dropped')).mockResolvedValue('screens'), p = part('p', get);
    await expect(p.load()).rejects.toThrow('line dropped'); expect(p.now()).toBeUndefined();
    expect(await p.load()).toBe('screens');
  });
});
describe('the rest of the app comes by itself', () => {
  it('one after the other, so that what the person does keeps the line', async () => {
    const order: string[] = [], gates: (() => void)[] = [], slow = (n: string) => part(n, () => new Promise<string>(r => { order.push(n); gates.push(() => r(n)); }));
    fetchAll([slow('a'), slow('b')], () => () => undefined); await settle(); expect(order).toEqual(['a']);
    gates[0](); await settle(); expect(order).toEqual(['a', 'b']);
  });
  it('a part that does not come holds up no other, and is asked again when the line is back, until all are here', async () => {
    let up = false; const got: string[] = [], a = part('a', async () => { if (!up) throw new Error('offline'); got.push('a'); return 'a'; }), b = part('b', async () => { got.push('b'); return 'b'; });
    let go: (() => void) | undefined; const again = vi.fn((f: () => void) => { go = f; return () => undefined; });
    const whole = vi.fn(); fetchAll([a, b], again, whole); await settle(); expect(whole).not.toHaveBeenCalled(); expect(got).toEqual(['b']); expect(again).toHaveBeenCalledTimes(1);
    up = true; go!(); await settle(); expect(got).toEqual(['b', 'a']); expect(again).toHaveBeenCalledTimes(1); expect(whole).toHaveBeenCalledTimes(1);
  });
  it('stops when the person leaves', async () => {
    const cancel = vi.fn(), b = vi.fn(async () => 'b'), stop = fetchAll([part('a', async () => { throw new Error('offline'); })], () => cancel); await settle(); stop(); expect(cancel).toHaveBeenCalled();
    const other = fetchAll([part('a', async () => 'a'), part('b', b)], () => () => undefined); other(); await settle(); expect(b).not.toHaveBeenCalled();
  });
});
describe('a request that hangs (P334 on #913, K1)', () => {
  const never = () => new Promise<string>(() => {});
  it('does not hold up the parts after it', async () => {
    vi.useFakeTimers(); try { const got: string[] = [], again = vi.fn(() => () => undefined); fetchAll([part('a', never), part('b', async () => { got.push('b'); return 'b'; })], again); await settle(); expect(got).toEqual([]);
      await vi.advanceTimersByTimeAsync(MOVE_ON_MS); expect(got).toEqual(['b']); expect(again).toHaveBeenCalledTimes(1); } finally { vi.useRealTimers(); }
  });
  it('is given up by renew, which sends a new one; the old answer changes nothing any more', async () => {
    let fail!: (e: Error) => void; const get = vi.fn<() => Promise<string>>().mockImplementationOnce(() => new Promise((_, no) => { fail = no; })).mockResolvedValue('screens'), p = part('p', get);
    void p.load().catch(() => undefined); const next = p.renew(); fail(new Error('given up')); expect(await next).toBe('screens'); expect(get).toHaveBeenCalledTimes(2); expect(p.now()).toBe('screens'); expect(await p.load()).toBe('screens'); expect(get).toHaveBeenCalledTimes(2);
  });
});
it('whoever asks while a request is being given up waits for the new one, and sends none of their own', async () => {
  let clear!: () => void; const get = vi.fn<() => Promise<string>>().mockImplementationOnce(() => new Promise(() => {})).mockResolvedValue('screens'), p = part('p', get, () => () => new Promise<void>(r => { clear = r; }));
  void p.load(); const tap = p.renew(), row = p.load(), other = p.renew(); await settle(); expect(get).toHaveBeenCalledTimes(1);
  clear(); expect(await Promise.all([tap, row, other])).toEqual(['screens', 'screens', 'screens']); expect(get).toHaveBeenCalledTimes(2);
});
describe('a new version published while the app is open', () => {
  const page = (n: string) => `<script src="/_expo/static/js/web/runtime-1.js"></script><script src="/_expo/static/js/web/index-${n}.js"></script>`, mine = '/_expo/static/js/web/index-old.js';
  it('is known by the first file of the page', async () => { expect(await replacedBy(mine, async () => page('new'))).toBe(true); expect(await replacedBy(mine, async () => page('old'))).toBe(false); });
  it('never on a guess: no connection, another page (a sign-in before the preview), or a phone', async () => {
    expect(await replacedBy(mine, async () => { throw new Error('offline'); })).toBe(false); expect(await replacedBy(mine, async () => '<h1>Log in</h1>')).toBe(false); expect(await replacedBy(null, async () => page('new'))).toBe(false);
  });
});
