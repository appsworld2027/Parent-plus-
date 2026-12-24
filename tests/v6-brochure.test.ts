// The brochure's PDF says what its screen says (V6-SCR-36, V6-R-44, QA-DEF-13576). Fictional data only.
import { describe, expect, it } from 'vitest';
import { programmePdf, type PdfResult } from '../src/creative';
import { V4_THEME } from '../src/identity';
import { shipped } from '../src/library';
import { programmeWords } from '../src/v6/identity/programme';
import { CTX, publishedSnap } from './v4plus/creative-fixtures';

const FACTS = { subject: 'Drawing & Art', name: 'Ananya', gains: ['Fine motor skills', 'Colour sense', 'Creative thinking', 'Confidence'], age: '5 to 12 years', daysAWeek: 3, minutes: 60 };
const shown = (r: PdfResult) => { if (!r.ok) throw new Error(JSON.stringify(r)); return [...Array.from(r.pdf, c => String.fromCharCode(c)).join('').matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\([\\()])/g, '$1')).join('\n'); };
const times = (n: number) => Array.from({ length: n }, (_, i) => `${['Mon', 'Wed', 'Fri'][i % 3]} \u00b7 ${1 + Math.floor(i / 3)} PM \u00b7 Class ${i + 1}`);
const make = (o: { timings?: string[]; facts?: Partial<typeof FACTS>; status?: 'draft' } = {}) => programmePdf(publishedSnap({ timings: o.timings ?? times(9), ...(o.status ? { status: o.status } : {}) }), V4_THEME, CTX, programmeWords({ ...FACTS, ...o.facts }, shipped));

describe('the brochure file', () => {
  it('has the title, the coach, every gain and the line at a glance of the screen', () => {
    const words = programmeWords(FACTS, shipped), text = shown(make()).replace(/\n/g, ' ');
    expect(words.title).toBe('Drawing & Art Programme'); expect(words.glance).toBe('Age: 5 to 12 years · 3 days a week · 60 min sessions');
    for (const line of [words.title, words.by, words.gainTitle, ...FACTS.gains, words.glanceTitle, words.glance]) expect(text).toContain(line.replace(/·/g, '\xB7'));
  });
  it('lists every class time, on as many pages as it takes, and none below the page', () => {
    for (const n of [1, 9, 40, 120]) { const r = make({ timings: times(n) }), text = shown(r); for (const line of times(n)) expect(text, `${n}: ${line}`).toContain(line.replace(/·/g, '\xB7')); if (r.ok) for (const x of r.texts) expect(x.y + x.h).toBeLessThanOrEqual(842 - 20); if (r.ok && n === 9) expect(r.pages).toBe(1); }
  });
  it('says nothing the screen does not: no fees, no weeks, no promise', () => { expect(shown(make())).not.toMatch(/fee|week \d|weekly|approves|updates arrive|safe/i); });
  it('leaves out what is not known, as the screen does', () => {
    const none = programmeWords({ ...FACTS, age: '', daysAWeek: 0, minutes: null }, shipped); expect(none.glance).toBe(shipped('brochure.nothing-yet')); expect(shown(make({ timings: [] }))).not.toContain('Class times');
    expect(programmeWords({ ...FACTS, daysAWeek: 1 }, shipped).glance).toContain('1 day a week');
  });
  it('keeps the earlier rules: nothing for a page that is not live, or with a child’s name in it', () => {
    expect(make({ status: 'draft' })).toMatchObject({ ok: false, reason: 'not_published' }); expect(programmePdf(publishedSnap(), V4_THEME, { ...CTX, learnerTokens: ['Colour'] }, programmeWords(FACTS, shipped))).toMatchObject({ ok: false, reason: 'unsafe_text' });
  });
});
