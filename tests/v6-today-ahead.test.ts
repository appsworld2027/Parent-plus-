// Home's facts are asked for while the gate still asks whether set-up is finished, and Home takes that answer (PR #965). It is shown only by Home, only to who asked, and only once.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { load, words } = vi.hoisted(() => ({ load: vi.fn(), words: vi.fn(async () => ({})) }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, AppState: { addEventListener: () => ({ remove: () => undefined }) } }));
vi.mock('../src/library', () => ({ loadCoachTypeWords: words }));
// What only `load` would ask: none of it is called here.
vi.mock('../src/staff/staffBatches', () => ({ batchNames: undefined })); vi.mock('../src/v6/growth/academyRead', () => ({ academyMembers: undefined })); vi.mock('../src/v6/students/forms', () => ({ feedbackForms: {} })); vi.mock('../src/v6/students/ownerReview', () => ({ savedForOwner: undefined })); vi.mock('../src/v6/today/team', () => ({ loadTeam: undefined }));
vi.mock('../src/v6/today/load', () => ({ loadTodayRows: load }));
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { GOOD_MS, askAhead, todayRows } from '../src/v6/today/ahead';
import { seen } from '../src/v6/shell/seen';
import { tellingWrites } from '../src/auth/writes';

const who = { academyId: 'a1', userId: 'u1', timezone: 'Asia/Kolkata', asks: true }, none = () => undefined;
beforeEach(() => { vi.useRealTimers(); seen.forget(); load.mockReset().mockImplementation(async () => ({ n: load.mock.calls.length })); });

describe('Home’s facts, asked ahead', () => {
  it('Home takes the answer that is under way and does not ask again', async () => { askAhead(who); expect(await todayRows(who, none)).toEqual({ n: 1 }); expect(load).toHaveBeenCalledTimes(1); });
  it('the words for this type of coach are asked for with them: Home waits for both, and they do not stand in line behind the lesson', () => { words.mockClear().mockRejectedValueOnce(new Error('offline')); askAhead(who); expect(words).toHaveBeenCalledTimes(1); });
  it('once: the next read is a new one', async () => { askAhead(who); await todayRows(who, none); expect(await todayRows(who, none)).toEqual({ n: 2 }); });
  it.each([['another coach', { userId: 'u2' }], ['another academy', { academyId: 'a2' }], ['another role', { asks: false }], ['another time zone', { timezone: 'Europe/Berlin' }]])('%s never gets it', async (_n, other) => {
    askAhead(who); expect(await todayRows({ ...who, ...other }, none)).toEqual({ n: 2 }); expect(await todayRows(who, none)).toEqual({ n: 3 }); // and it is gone
  });
  it('set-up came first and took its time: Home asks anew', async () => { vi.useFakeTimers(); askAhead(who); vi.advanceTimersByTime(GOOD_MS + 1); expect(await todayRows(who, none)).toEqual({ n: 2 }); });
  it('signed out meanwhile: it is forgotten', async () => { askAhead(who); seen.forget(); expect(await todayRows(who, none)).toEqual({ n: 2 }); });
  // P420 on #965: a kept week was confirmed right after opening, and Home said that there are no classes.
  const sends = (path: string) => tellingWrites(async () => new Response('{}'))(`https://example.supabase.co/rest/v1/${path}`, { method: 'POST', body: '{}' });
  it.each(['rpc/save_week_classes', 'class_sessions'])('something Home shows was saved meanwhile (%s): Home asks anew', async path => { askAhead(who); await sends(path); expect(await todayRows(who, none)).toEqual({ n: 2 }); });
  it('the save was under way when the facts were asked, and ended after: Home asks anew', async () => {
    let end: (r: Response) => void = none; const saving = tellingWrites(() => new Promise(r => { end = r; }))('https://example.supabase.co/rest/v1/class_sessions', { method: 'POST', body: '{}' }); askAhead(who); end(new Response('{}')); await saving; expect(await todayRows(who, none)).toEqual({ n: 2 });
  });
  it.each(['rpc/coach_onboarding_set', 'rpc/coach_home_ready', 'coach_look'])('the gate’s own mark, a question or something Home never shows (%s) keeps it', async path => { askAhead(who); await sends(path); expect(await todayRows(who, none)).toEqual({ n: 1 }); });
  it('a refusal is Home’s refusal, and nobody else hears of it', async () => { load.mockRejectedValueOnce(new Error('refused')); askAhead(who); await new Promise(r => setTimeout(r, 0)); await expect(todayRows(who, none)).rejects.toThrow('refused'); });
  it('a slow answer about the courses reaches Home, whether it came before Home opened or after', async () => {
    let tell: (f: unknown) => void = none; load.mockImplementation(async (i: { later: (f: unknown) => void }) => { tell = i.later; return {}; });
    const early = () => 1, late = () => 2, heard = vi.fn(); askAhead(who); tell(early); await todayRows(who, heard as never); tell(late); expect(heard.mock.calls.map(c => c[0])).toEqual([early, late]);
  });
});
