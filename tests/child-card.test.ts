// Coach Plus item 5: child card = monthly report + dated observations + what the class works on next (CC-01..10).
import { describe, expect, it } from 'vitest';
import { monthlyReport } from '../src/reports/monthlyReport';
import { stageNames } from '../src/teachingpath/path';
const tz = 'Asia/Kolkata';
const att = [3, 10, 17].map((d, i) => ({ status: i === 2 ? 'absent' : 'present', starts_at: `2026-11-${String(d).padStart(2, '0')}T12:00:00Z` }));
const n = (d: number, note: string) => ({ recorded_at: `2026-11-${String(d).padStart(2, '0')}T08:00:00Z`, note });
describe('child card', () => {
  it('CC-01 each observation line carries its date in the academy timezone', () => {
    const r = monthlyReport('Fictional Academy', 'Ria', '2026-11', tz, att, [n(12, 'Rolled a coil')]);
    expect(r.text).toContain('• 12 Nov: Rolled a coil');
  });
  it('CC-02 date uses academy timezone at the day boundary', () => {
    const r = monthlyReport('A', 'B', '2026-11', tz, att, [{ recorded_at: '2026-11-11T19:00:00Z', note: 'Late night note' }]);
    expect(r.text).toContain('• 12 Nov: Late night note');
  });
  it('CC-03 at most 3 observations, newest first', () => {
    const r = monthlyReport('A', 'B', '2026-11', tz, att, [1, 2, 3, 4].map(d => n(d, `Obs ${d}`)));
    expect(r.notes).toEqual(['Obs 4', 'Obs 3', 'Obs 2']); expect(r.text).not.toContain('Obs 1');
  });
  it('CC-04 "what the class works on next" appears when the coach gives it, trimmed to 120 characters', () => {
    expect(monthlyReport('A', 'B', '2026-11', tz, att, [], '  Shaping with a plan  ').text).toContain('Next in class: Shaping with a plan');
    const long = monthlyReport('A', 'B', '2026-11', tz, att, [], 'x'.repeat(200)).text;
    expect(long).toContain('Next in class: ' + 'x'.repeat(120)); expect(long).not.toContain('x'.repeat(121));
  });
  it('CC-05 blank next line adds nothing', () => {
    expect(monthlyReport('A', 'B', '2026-11', tz, att, [], '   ').text).not.toContain('Next in class');
    expect(monthlyReport('A', 'B', '2026-11', tz, att, []).text).not.toContain('Next in class');
  });
  it('CC-06 too little recorded: says so plainly instead of padding', () => {
    const r = monthlyReport('A', 'B', '2026-11', tz, [att[0]], []);
    expect(r.thin).toBe(true); expect(r.text).toContain('Not much was recorded this month, so this is a short update.');
    expect(monthlyReport('A', 'B', '2026-11', tz, att, [n(5, 'x')]).thin).toBe(false);
  });
  it('CC-07 an empty month stays "Nothing was recorded" and is not offered for sharing', () => {
    const r = monthlyReport('A', 'B', '2026-09', tz, att, [], 'Shaping'); expect(r.empty).toBe(true); expect(r.text).toContain('Nothing was recorded this month.'); expect(r.text).not.toContain('Next in class');
  });
  it('CC-08 no scores, ranks or comparisons appear in the card text', () => {
    const t = monthlyReport('A', 'B', '2026-11', tz, att, [n(5, 'Good')], 'Next thing').text.toLowerCase();
    for (const w of ['rank', 'score', 'behind', 'compared', 'better than', 'deadline']) expect(t).not.toContain(w);
  });
  it('CC-09 stageNames lists the approved stages to pick from; empty when nothing approved', () => {
    expect(stageNames({ batchId: 'b', draft: null, versions: [] })).toEqual([]);
    const p = { batchId: 'b', draft: { stages: [{ name: 'Draft only', when: '', acts: [], signs: [] }], source: 's' }, versions: [{ version: 1, approvedAt: 'x', stages: [{ name: 'One', when: '', acts: [], signs: [] }, { name: 'Two', when: '', acts: [], signs: [] }] }] };
    expect(stageNames(p)).toEqual(['One', 'Two']);
  });
});
