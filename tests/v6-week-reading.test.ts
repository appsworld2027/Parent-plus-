// V6.4 step 2 of the sheet: the coach's words become classes to check, by AI or, when that cannot be, by the fixed rules. What is missing stays empty, what was worked out is marked. Fictional data only.
import { afterEach, describe, expect, test, vi } from 'vitest';
const live = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('../src/auth/client', () => ({ supabase: { functions: { invoke: live.invoke } } }));
import { draftsToSittings, missing, readByRules, readWords, type Draft } from '../src/v6/week/reading';
import { DEFAULT_NAME } from '../src/v6/week/week';

const academy = '00000000-0000-4000-8000-000000000001', SAID = 'Beginners Monday and Wednesday 4 pm at Kothrud';
const draft = (over: Partial<Draft> = {}): Draft => ({ name: 'Beginners', days: ['Mon', 'Wed'], start: '16:00', end: null, place: null, chk: {}, ...over });
const ai = (classes: unknown) => ({ ask: async () => ({ classes }) });
const raw = (over: object = {}) => ({ name: 'Beginners', days: ['Mon', 'Wed'], start: '16:00', end: null, place: 'Kothrud', worked_out: [], ...over });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); live.invoke.mockReset(); });

describe('read by AI', () => {
  test('its classes, with what it worked out marked', async () => {
    expect(await readWords(academy, 'voice', SAID, ai([raw({ worked_out: ['days', 'time'] }), raw({ name: 'Advanced', days: [], start: null, place: null })]))).toEqual({ by: 'ai', classes: [draft({ place: 'Kothrud', chk: { days: true, time: true } }), draft({ name: 'Advanced', days: [], start: null })] });
  });
  test('a class without a name is called what V6 calls it, and that is marked', async () => { expect((await readWords(academy, 'text', SAID, ai([raw({ name: null })]))).classes[0]).toMatchObject({ name: DEFAULT_NAME, chk: { name: true } }); });
  test('no classes is an answer: the fixed rules are not asked', async () => { expect(await readWords(academy, 'text', SAID, ai([]))).toEqual({ by: 'ai', classes: [] }); });
  test('asks the server once, with the words only', async () => {
    live.invoke.mockResolvedValue({ data: { classes: [raw()] }, error: null }); expect((await readWords(academy, 'photo', SAID)).by).toBe('ai');
    expect(live.invoke).toHaveBeenCalledExactlyOnceWith('week-read', { body: { academy, way: 'photo', words: SAID }, timeout: 20_000 });
  });
});
describe('read by the fixed rules when AI cannot', () => {
  const same = async (deps: Parameters<typeof readWords>[3], why: string) => expect(await readWords(academy, 'voice', SAID, deps)).toEqual({ by: 'rules', why, classes: [draft({ place: 'Kothrud' })] });
  test.each(['OFF', 'SETUP', 'LIMIT', 'LIMIT_MONTH', 'PROVIDER', 'UNAVAILABLE', 'UNAUTHORIZED', 'INVALID'])('the server says %s', async code => { live.invoke.mockResolvedValue({ data: null, error: { context: { json: async () => ({ code }) } } }); await same(undefined, code); });
  test('no connection, no such function, no body, no list', async () => {
    live.invoke.mockRejectedValue(new Error('offline')); await same(undefined, 'UNAVAILABLE'); live.invoke.mockResolvedValue({ data: null, error: { context: { json: async () => { throw new Error('html'); } } } }); await same(undefined, 'UNAVAILABLE');
    for (const data of [null, 'x', {}, { classes: 'x' }, { classes: [raw({ days: ['Funday'] })] }, { classes: [raw({ start: '4 pm' })] }, { classes: [null] }]) { live.invoke.mockResolvedValue({ data, error: null }); await same(undefined, 'PROVIDER'); }
  });
  test('offline it does not ask at all', async () => { vi.stubGlobal('navigator', { onLine: false }); await same(undefined, 'OFFLINE'); expect(live.invoke).not.toHaveBeenCalled(); });
  test('more words than the server takes are not cut and not sent', async () => { const r = await readWords(academy, 'photo', `${SAID}\n${'x '.repeat(1000)}`); expect(r.by).toBe('rules'); expect(r.classes[0]).toMatchObject({ days: ['Mon', 'Wed'], start: '16:00' }); expect(live.invoke).not.toHaveBeenCalled(); });
  test('a very long text is read up to a length, ends at a whole line, and holds nobody up', async () => {
    const line = 'Beginners Monday and Wednesday at 4 pm and Advanced Saturday 10 am\n', from = performance.now(), r = await readWords(academy, 'photo', line + 'word\n'.repeat(40_000) + 'Violin Sunday 9 am'); expect(performance.now() - from).toBeLessThan(2000); expect(r.classes.map(d => d.name)).toEqual(['Beginners', 'Advanced']);
    const many = Array.from({ length: 400 }, (_, i) => `Group ${i} Monday 4 pm`).join('\n'); expect((await readWords(academy, 'photo', many)).classes.every(d => /^Group \d+$/.test(d.name) && d.start === '16:00')).toBe(true);
  });
  test('after 20 seconds the coach waits no longer, and a late answer changes nothing', async () => {
    vi.useFakeTimers(); let late: (v: unknown) => void = () => undefined, got: unknown = null;
    void readWords(academy, 'voice', SAID, { ask: () => new Promise(ok => { late = ok; }) }).then(r => { got = r; }); await vi.advanceTimersByTimeAsync(19_900); expect(got).toBeNull(); await vi.advanceTimersByTimeAsync(200); expect(got).toMatchObject({ by: 'rules', why: 'LATE' });
    const first = got; late({ classes: [] }); await vi.advanceTimersByTimeAsync(1); expect(got).toBe(first);
  });
});
describe('the fixed rules as classes to check', () => {
  const rows = (t: string) => readByRules(t).map(d => `${d.name} | ${d.days.join(' ')} | ${d.start ?? '-'}${d.end ? `-${d.end}` : ''} | ${Object.keys(d.chk).join(' ')}`);
  test('days of one class are one card; an end that was said stays, one that was not is not made up', () => { expect(rows('Beginners Mon Wed 4 pm and Advanced Sat 10 am to 11:30 am')).toEqual(['Beginners | Mon Wed | 16:00 | ', 'Advanced | Sat | 10:00-11:30 | ']); });
  test('the same class with another end on another day is another card, so no end is lost', () => { expect(rows('Art Mon 4-5:30 pm, Art Tue 4-6 pm')).toEqual(['Art | Mon | 16:00-17:30 | ', 'Art | Tue | 16:00-18:00 | ']); });
  test('without a time, without a day, without a name', () => {
    expect(rows('Beginners Monday and Wednesday, Advanced Saturday 10 am')).toContain('Beginners | Mon Wed | - | '); expect(rows('Beginners at 4 pm')).toEqual(['Beginners |  | 16:00 | ']); expect(rows('Monday 4 pm')).toEqual([`${DEFAULT_NAME} | Mon | 16:00 | name`]);
  });
  test('words about the day or the hour that were not understood are a mark, not a second card', () => { expect(readByRules('Art every alternate Monday 4 pm')).toMatchObject([{ days: ['Mon'], start: '16:00', chk: { days: true } }]); expect(readByRules('Art Monday around 4 pm')).toMatchObject([{ days: ['Mon'], start: '16:00', chk: { time: true } }]); });
  test('nothing in it, nothing out', () => { expect(readByRules('I love teaching')).toEqual([]); });
});
describe('from the check step to the week', () => {
  test('what is missing is named, in the order of the card', () => { expect(missing(draft())).toEqual([]); expect(missing(draft({ name: ' ', days: [], start: null }))).toEqual(['name', 'days', 'time']); expect(missing(draft({ start: '25:00' }))).toEqual(['time']); expect(missing(draft({ name: 'x'.repeat(101) }))).toEqual(['name']); });
  test('one class with something missing: nothing goes on', () => { expect(draftsToSittings([draft(), draft({ name: 'Advanced', start: null })])).toBeNull(); });
  test('complete classes become sittings; an hour where no end was said; a repeat goes once', () => {
    expect(draftsToSittings([draft({ name: ' Beginners ', place: 'Kothrud' }), draft({ days: ['Wed'] }), draft({ name: 'Advanced', days: ['Sat'], start: '10:00', end: '11:30' })])).toEqual([
      { day: 'Mon', start: '16:00', end: '17:00', name: 'Beginners', place: 'Kothrud' }, { day: 'Wed', start: '16:00', end: '17:00', name: 'Beginners', place: 'Kothrud' }, { day: 'Sat', start: '10:00', end: '11:30', name: 'Advanced' }]);
  });
  test('a start the coach moved past the old end, or near midnight, still ends after it starts', () => { expect(draftsToSittings([draft({ days: ['Mon'], start: '18:00', end: '17:00' })])![0].end).toBe('19:00'); expect(draftsToSittings([draft({ days: ['Mon'], start: '23:30' })])![0].end).toBe('23:59'); expect(missing(draft({ start: '23:59' }))).toEqual(['time']); });
  test('nothing to save is an empty week', () => { expect(draftsToSittings([])).toEqual([]); });
});
