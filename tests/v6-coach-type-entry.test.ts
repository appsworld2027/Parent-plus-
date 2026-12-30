// Today waits for the words of the coach's type once; opened again it has them at once, so it is never held up a second time.
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
const slow = vi.hoisted(() => ({ on: false }));
const library = vi.hoisted(() => ({ newest: null as null | (() => Promise<unknown>) }));
vi.mock('../src/curriculum/lessons', async real => { const m = await real<typeof import('../src/curriculum/lessons')>(); return { ...m, loadCoachType: (e: never) => (library.newest ? library.newest() : m.loadCoachType(e)) }; });
vi.mock('../src/library', async real => { const m = await real<typeof import('../src/library')>(); return { ...m, loadCoachTypeWords: () => (slow.on ? new Promise<never>(() => undefined) : m.loadCoachTypeWords()) }; });
import { coachEntry, entryNow } from '../src/v6/coachType/useCoachEntry';

it('nothing before the first read, then at once, for each type by itself', async () => {
  expect(entryNow('home_tutor')).toBeUndefined(); expect((await coachEntry('home_tutor'))?.coachType).toBe('home_tutor'); expect(entryNow('home_tutor')?.coachType).toBe('home_tutor'); expect(entryNow('part_time')).toBeUndefined();
});
it('a read that took too long gives none and keeps none, so the next opening asks again', async () => { slow.on = true; expect(await coachEntry('full_time', 5)).toBeNull(); expect(entryNow('full_time')).toBeUndefined(); slow.on = false; expect((await coachEntry('full_time'))?.coachType).toBe('full_time'); });
it('never waits for the database: the app’s own words now, the founders’ newer copy at the next opening', async () => {
  let arrive!: (e: unknown) => void; library.newest = () => new Promise(done => { arrive = done; });
  const now = await coachEntry('returning'); expect(now?.version).toBe(2); arrive({ ...now!, version: 9 }); await new Promise(r => setTimeout(r, 0)); expect(entryNow('returning')?.version).toBe(9);
  library.newest = () => Promise.reject(new Error('offline')); expect((await coachEntry('invited'))?.coachType).toBe('invited'); await new Promise(r => setTimeout(r, 0)); expect(entryNow('invited')?.coachType).toBe('invited');
});
