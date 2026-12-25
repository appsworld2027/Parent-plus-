// @vitest-environment happy-dom
// The coach taps, the app first reads something, and meanwhile the coach leaves (P125, 25 Dec 2026): what others would see, or what starts the microphone or makes classes, is not done any more. Fictional data.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const page = vi.hoisted(() => ({ names: (() => undefined) as (v: string[]) => void, calls: [] as string[], fee: { monthly_fee_paise: 100 } }));
vi.mock('../../src/auth/client', () => { const q: any = { select: () => q, eq: () => q, limit: async () => { page.calls.push('read fee'); return { data: [page.fee], error: null }; }, update: () => { page.calls.push('write fee'); return q; } }; return { supabase: { from: () => q, rpc: async (name: string) => { if (name === 'settle_fee_plan') return { data: null, error: { code: 'PGRST202' } }; page.calls.push(name); return { data: true, error: null }; } } }; });
vi.mock('../../src/coachpage/service', async real => ({ ...await real<object>(), loadChildNames: () => new Promise<string[]>(done => { page.names = done; }), savePage: async () => { page.calls.push('save'); }, setBatchOnPage: async () => { page.calls.push('class'); }, publishPage: async () => { page.calls.push('publish'); } }));
vi.mock('../../src/creative/ui', async real => ({ ...await real<object>(), brochureFile: async () => [{ name: 'fictional.pdf', blob: new Blob(['x']) }], saveFile: () => { page.calls.push('saved'); return true; } }));
import { publish, shareFile } from '../../src/v6/identity/actions';
import { saveWeek, type SaveDeps } from '../../src/v6/week/save';
import { parseWeek } from '../../src/v6/week/week';
import { settlePlannedFee } from '../../src/fees/service';
import { createWebEngine } from '../../src/voice/Recorder';

const soon = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
beforeEach(() => { page.calls = []; vi.unstubAllGlobals(); });

describe('the coach’s page', () => {
  const data = { my: { status: 'off', v1: { activity: 'Clay', about: '', age_group: '', area: '', price_note: '' } }, adds: [{ id: 'b1', page_seats: null }], live: false } as never, words = { activity: 'Clay', about: 'Clay for children.' };
  it('is not published once the coach has gone back while the names were being read', async () => {
    let here = true; const job = publish(data, words, () => here); await soon(); here = false; page.names([]); expect(await job).toEqual({ ok: false, left: true }); expect(page.calls).toEqual([]);
  });
  it('is published while the coach is there', async () => { const job = publish(data, words, () => true); await soon(); page.names([]); expect(await job).toMatchObject({ ok: true }); expect(page.calls.at(-1)).toBe('publish'); });
  const file = (still: () => boolean) => { const share = vi.fn(async () => undefined); vi.stubGlobal('navigator', { share, canShare: () => true }); return { share, job: shareFile('brochure', { coachName: 'Asha', activity: 'Clay' } as never, {} as never, 'https://example.test', {} as never, still) }; };
  it('a file is neither shared nor saved once the coach has left', async () => { let here = true; const { share, job } = file(() => here); await soon(); here = false; page.names([]); expect(await job).toBe('left'); expect(share).not.toHaveBeenCalled(); expect(page.calls).toEqual([]); });
  it('a file is shared while the coach is there', async () => { const { share, job } = file(() => true); await soon(); page.names([]); expect(await job).toBe('shared'); expect(share).toHaveBeenCalledTimes(1); });
});
describe('a class added by hand', () => {
  const deps = (gate: Promise<unknown>) => { const writes: string[] = []; return { writes, d: { now: () => new Date('2026-12-23T04:30:00Z'), batches: async () => { await gate; return []; }, sessionsFrom: async () => [], holidays: async () => [], saveBatch: async () => { writes.push('batch'); }, saveClass: async () => { writes.push('class'); } } as SaveDeps }; };
  it('is not made when the coach has cancelled while the schedule was being read', async () => {
    let go!: () => void, here = true; const { d, writes } = deps(new Promise<void>(r => { go = r; })), job = saveWeek('a1', 'Asia/Kolkata', parseWeek('Mon 4pm Left'), d, { byHand: true, still: () => here });
    await soon(); here = false; go(); expect(await job).toMatchObject({ left: true, failed: 0 }); expect(writes).toEqual([]);
  });
  it('once the first class is written the others follow: half a week helps nobody', async () => {
    let here = true; const { d, writes } = deps(Promise.resolve()); d.saveBatch = async () => { writes.push('batch'); here = false; };
    expect((await saveWeek('a1', 'Asia/Kolkata', parseWeek('Mon 4pm Whole'), d, { byHand: true, still: () => here })).left).toBeUndefined(); expect(writes.filter(w => w === 'class')).toHaveLength(8);
  });
});
describe('a planned fee', () => {
  const unused = { batch: 'b1', planned: 200, now: 100, from: '2026-01-01' } as never;
  it('is not put in use once the coach has left Fees while the fee of today was being read (a server that needs two steps)', async () => { await settlePlannedFee('a1', unused, 'planned', '2026-12-25', 'r1', () => !page.calls.includes('read fee')); expect(page.calls).toEqual(['read fee']); });
});
describe('the microphone', () => {
  const mic = () => { const track = { stop: vi.fn() }, started = vi.fn(); let allow!: () => void; class Rec { state = 'inactive'; start() { this.state = 'recording'; started(); } stop() { this.state = 'inactive'; } }
    vi.stubGlobal('MediaRecorder', Rec); vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => new Promise(done => { allow = () => done({ getTracks: () => [track] }); }) } }); return { track, started, allow: () => allow() }; };
  it('does not open when the coach left while the browser was asking for it', async () => {
    const m = mic(), engine = createWebEngine()!, job = engine.start().then(() => 'on', () => 'off'); engine.cancel(); m.allow(); expect(await job).toBe('off'); expect(m.started).not.toHaveBeenCalled(); expect(m.track.stop).toHaveBeenCalledTimes(1);
  });
  it('opens as before when the coach stays, and again after an earlier one was left', async () => { const m = mic(), engine = createWebEngine()!; engine.cancel(); const job = engine.start(); m.allow(); await job; expect(m.started).toHaveBeenCalledTimes(1); expect(m.track.stop).not.toHaveBeenCalled(); });
});
