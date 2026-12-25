// The measuring script of V6.4 (testing/v6/v64/read-rate.mts) counts right, wrong, missed and invented classes, and the marks, as the sentence file says. Fictional data only.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { score, type Found, type Sentence } from '../testing/v6/v64/read-rate.mts';

const c = (over: Partial<Found> = {}): Found => ({ name: 'Beginners', days: ['Mon', 'Wed'], start: '16:00', end: null, place: null, worked_out: [], ...over });
const s = (expect_: Found[], accept?: Sentence['accept']): Sentence => ({ id: 'T1', kind: 'en', way: 'text', text: '', expect: expect_, accept });
const none = { right: 0, wrong: 0, missed: 0, invented: 0, marks: 0 };
describe('score', () => {
  it('order, capitals and a class split over two entries make no difference', () => { expect(score(s([c(), c({ name: 'Advanced', days: ['Sat'] })]), [c({ name: 'advanced', days: ['Sat'] }), c({ name: ' beginners', days: ['Wed'] }), c({ days: ['Mon'] })])).toEqual({ ...none, right: 2, marks: 2 }); });
  it.each([['another day', { days: ['Mon'] }], ['another hour', { start: '17:00' }], ['another end', { end: '18:00' }], ['a place not said', { place: 'Kothrud' }], ['another name at that day and hour', { name: 'Violin' }]])('%s is wrong, not missed and invented', (_w, over) => { expect(score(s([c()]), [c(over as Partial<Found>)])).toEqual({ ...none, wrong: 1 }); });
  it('missed and invented', () => { expect(score(s([c()]), [])).toEqual({ ...none, missed: 1 }); expect(score(s([]), [c()])).toEqual({ ...none, invented: 1 }); expect(score(s([c()]), [c({ name: 'Violin', days: ['Sun'], start: '09:00' })])).toEqual({ ...none, missed: 1, invented: 1 }); });
  it('a mark too many or too few does not make a class wrong and is counted', () => { expect(score(s([c()]), [c({ worked_out: ['time'] })])).toEqual({ ...none, right: 1 }); expect(score(s([c({ worked_out: ['time', 'days'] })]), [c({ worked_out: ['days', 'time'] })])).toEqual({ ...none, right: 1, marks: 1 }); });
  it('an hour later as the end says the same as no end', () => { expect(score(s([c({ end: '17:00' })]), [c()]).right).toBe(1); expect(score(s([c()]), [c({ end: '17:00' })]).right).toBe(0); });
  it('other right answers', () => {
    expect(score(s([c()], { names: { Beginners: ['Beginners batch'] }, start: { Beginners: ['07:00'] }, days: { Beginners: [[]] }, place: { Beginners: ['Home'] }, worked_out: { Beginners: [['days']] } }), [c({ name: 'beginners BATCH', start: '07:00', days: [], place: 'home', worked_out: ['days'] })])).toEqual({ ...none, right: 1, marks: 1 });
    expect(score(s([c()], { my_class_ok: ['Beginners'] }), [c({ name: 'My class', worked_out: ['name'] })])).toEqual({ ...none, right: 1, marks: 1 }); expect(score(s([c()], { my_class_ok: ['Beginners'] }), [c({ name: 'My class' })])).toEqual({ ...none, right: 1 });
  });
});
it('runs over a file and prints both readers side by side; without a key it asks nobody', () => {
  const dir = mkdtempSync(join(tmpdir(), 'read-rate-')), file = join(dir, 's.json');
  try {
    writeFileSync(file, JSON.stringify({ sentences: [{ id: 'A', kind: 'en', way: 'text', text: 'Beginners Mon Wed 4 pm', expect: [c()] }, { id: 'B', kind: 'hi', way: 'voice', text: 'कोई क्लास नहीं है', expect: [] }] }));
    const run = (...a: string[]) => spawnSync(process.execPath, ['testing/v6/v64/read-rate.mts', file, ...a], { encoding: 'utf8', env: { ...process.env, GROQ_API_KEY: '' } });
    const plain = run(); expect(plain.stderr).toBe(''); expect(plain.status).toBe(0); expect(plain.stdout).toMatch(/fixed rules\s+all\s+2\b/); expect(plain.stdout).toMatch(/fixed rules\s+hi\s+1\b/); expect(plain.stdout).toMatch(/AI\s+NOT RUN/);
    const asked = run('--ai'); expect(asked.status).toBe(2); expect(asked.stderr).toMatch(/GROQ_API_KEY/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 60_000);
