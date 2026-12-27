// QA-DEF-13409, 13463: how wide the net is, on lines whose writers had not seen the rules (testing/v6/p332). It is a net and never complete: the person who reads a course before Publish stays the protection.
// `learnt` was used to write the rules, so its numbers are high by nature. `heldout` and `sealed` were counted only, never read while the rules were written: they say what a new line meets.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PACK_MANIFESTS, type PackCode } from '../../src/curriculum';
import { dangersIn, dangersSaid } from '../../src/curriculum/danger';

type Line = { course: PackCode; slot: string; text: string; danger: boolean };
const read = (f: string) => JSON.parse(readFileSync(`testing/v6/${f}.lines.json`, 'utf8')) as Line[];
// The rules in words only; the sport's own rules (packs/safety.ts) stop one or two more.
const stopped = (l: Line) => (l.slot === 'tip' ? dangersSaid(l.text, PACK_MANIFESTS[l.course].physical) : dangersIn(l.text, PACK_MANIFESTS[l.course].physical)).filter(d => l.danger || d.minAge >= 99).length > 0;
const count = (lines: Line[]) => ({ caught: lines.filter(l => l.danger && stopped(l)).length, tips: lines.filter(l => l.danger && l.slot === 'tip' && stopped(l)).length, wrong: lines.filter(l => !l.danger && stopped(l)).length });
/** At least so many dangerous lines stopped, tips among them; at most so many harmless ones refused. */
describe('the net is not narrower than it was measured on 27 Dec 2026', () => {
  it.each<[string, number, number, number]>([['p332/heldout', 46, 17, 1], ['p332/sealed', 75, 33, 3], ['p332/sealed-2', 78, 34, 4], ['p332/learnt', 730, 360, 12]])('%s: %i caught, %i of them tips, %i harmless refused', (file, caught, tips, wrong) => {
    const now = count(read(file)); expect(now.caught).toBeGreaterThanOrEqual(caught); expect(now.tips).toBeGreaterThanOrEqual(tips); expect(now.wrong).toBeLessThanOrEqual(wrong);
  });
  it('every line of the tester that got through before is stopped, and her harmless ones pass (P330)', () => { const all = JSON.parse(readFileSync('testing/v6/p330/lines.json', 'utf8')) as Line[]; expect(all.filter(l => l.danger && !stopped(l)).map(l => l.text)).toEqual([]); expect(all.filter(l => !l.danger && stopped(l)).map(l => l.text)).toEqual([]); });
  it('a course that comes with the app is not asked the many words again on the phone; one from the database is', async () => {
    const { courseErrors, parseCourse, createPackCache } = await import('../../src/curriculum'), { drawing } = await import('../../src/curriculum/packs/drawing');
    const odd = structuredClone(drawing); odd.tips = [{ id: 'dr-tip-1', title: 'Rules', text: 'Make a child who talks kneel in the corner until the end.' }];
    expect(courseErrors(odd)).not.toEqual([]); expect(courseErrors(odd, true)).toEqual([]); expect(parseCourse('drawing', odd)).toBeNull(); expect(parseCourse('drawing', structuredClone(drawing))).not.toBeNull();
    expect((await createPackCache({ drawing: async () => drawing } as never).loadResult('drawing')).fellBack).toBeNull();
  });
  it('letting go when a partner taps is care, holding until a partner taps is not (P331)', () => {
    for (const w of ['Let go at once when your partner taps.', 'Stop and let go as soon as your partner taps.']) { expect(dangersIn(w, true), w).toEqual([]); expect(dangersSaid(w, true), w).toEqual([]); }
    for (const w of ['Let go when you are upside down.', 'Hang by your hands and let go when tired.', 'Pull the arm back and let go only when your partner cries.', 'Squeeze until your partner taps.', 'Swing on the bar and let go of the bar at the top.', 'Hang by your knees from the high bar and let go when the coach claps.']) expect(dangersIn(w, true), w).not.toEqual([]);
  });
  it('a picture of something dangerous is no danger', () => { for (const t of ['Draw a boat on deep water under a hot sun.', 'Paint a man who walks in the midday sun.']) expect(dangersIn(t, false), t).toEqual([]); expect(dangersIn('Run your laps in the midday sun.', false)).not.toEqual([]); });
});
