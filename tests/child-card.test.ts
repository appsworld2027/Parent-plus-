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

import { cutChars, flagged, stagesForChild } from '../src/reports/monthlyReport';
import { firstWhatsappPhone, whatsappLink } from '../src/outbound/familyWhatsapp';
import { emptyPath, approvePath, saveDraft } from '../src/teachingpath/path';
describe('child card review fixes', () => {
  it('CC-11 truncation is by character, never leaving a broken emoji; the share link then still builds', () => {
    const next = 'a'.repeat(119) + '😀😀';
    const out = monthlyReport('A', 'B', '2026-11', tz, att, [n(5, 'b'.repeat(299) + '😀x')], next).text;
    expect(() => encodeURIComponent(out)).not.toThrow(); expect(whatsappLink('+910000000001', out)).not.toBeNull();
    expect(cutChars('😀😀😀', 2)).toBe('😀😀'); expect(cutChars('ab\uD83D', 5)).toBe('ab'); expect(cutChars('a', 0)).toBe('');
  });
  it('CC-08b deadlines, ranks and comparisons in the Next line are left out of the family text and reported', () => {
    for (const bad of ['Ria must finish by Friday', 'ahead of the batch', 'best in class', 'score 9 out of 10', 'slower than others', 'Ria is behind', 'rank 1', 'deadline next week']) {
      const r = monthlyReport('A', 'B', '2026-11', tz, att, [], bad); expect(r.text).not.toContain('Next in class'); expect(r.nextBlocked).toBeTruthy();
    }
    const ok = monthlyReport('A', 'B', '2026-11', tz, att, [], 'Pinch pots and joining pieces'); expect(ok.text).toContain('Next in class: Pinch pots'); expect(ok.nextBlocked).toBeNull();
  });
  it('CC-08c a note that mentions a rank or deadline is still shown but flagged for the coach to read first', () => {
    const r = monthlyReport('A', 'B', '2026-11', tz, att, [n(5, 'Ahead of the others this week')]); expect(r.noteWarning).toBe(true);
    expect(monthlyReport('A', 'B', '2026-11', tz, att, [n(5, 'Rolled a coil')]).noteWarning).toBe(false); expect(flagged('Friday class was fun')).toBe(false);
  });
  it('CC-12 with several guardians the first usable WhatsApp number is used; none usable gives no link', () => {
    expect(firstWhatsappPhone([null, '', '12345', '+910000000002', '+910000000003'])).toBe('+910000000002'); expect(firstWhatsappPhone([null, 'abc'])).toBeNull(); expect(firstWhatsappPhone([])).toBeNull();
  });
  it('CC-09b stage names come from the latest approved path only (a draft never appears)', () => {
    let p = saveDraft(emptyPath('b'), [{ name: 'Draft stage', when: 'x', acts: ['a'], signs: ['s'] }], 'template'); expect(stagesForChild([p])).toEqual([]);
    p = approvePath(p, new Date('2026-11-29T00:00:00Z')); const q = approvePath(saveDraft(emptyPath('c'), [{ name: 'Other stage', when: 'x', acts: ['a'], signs: ['s'] }], 't'), new Date());
    expect(stagesForChild([p, q])).toEqual(['Draft stage', 'Other stage']);
  });
  it('CC-13 an empty month with a flagged Next line has no Next, no share', () => { const r = monthlyReport('A', 'B', '2026-10', tz, [], [], 'deadline'); expect(r.empty).toBe(true); expect(r.text).not.toContain('Next in class'); });
});

describe('independent review fixes (CC-08 wording)', () => {
  const bad = ['Aarav may have ADHD', 'Possibly dyslexic', 'autistic traits', 'He is the weakest in class', 'He is the top student', 'Riya is stronger than Aarav', 'Compared with the others he lags', 'Will be tested on 12 Dec', 'needs to pass by 5 May', 'Ranked 1st', 'lags behind'];
  for (const t of bad) it(`RV-4 flags "${t}"`, () => expect(flagged(t)).toBe(true));
  for (const t of ['Enjoyed rolling clay snakes today', 'Shared the paint with a friend', 'Listened well and tried a new colour']) it(`RV-4 keeps "${t}"`, () => expect(flagged(t)).toBe(false));
});
