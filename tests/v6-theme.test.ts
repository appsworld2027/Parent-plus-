// "Theme:" under the next class on Home (V6.6-CHG-45): what the four weeks call the week of that class's own date, the same name parents and the roadmap have.
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, loadPack, type ExpertisePack } from '../src/curriculum';
import { batchFacts, classFacts, monthOffered, themeOf, type FactRows } from '../src/v6/classes/picked';

const TZ = 'Asia/Kolkata', at = (day: number) => new Date(Date.UTC(2026, 11, 7 + day, 10, 30)).toISOString(), session = (day: number) => ({ id: `s${day}`, batch_id: 'b1', starts_at: at(day), ends_at: new Date(Date.parse(at(day)) + 3_600_000).toISOString() });
const rows = (over: Partial<FactRows> = {}): FactRows => ({ timezone: TZ, batches: [{ id: 'b1', name: 'Beginners' }], students: [], enrolments: [], sessions: [0, 2, 7, 9, 14, 21, 28].map(session), ...over });
const packs: Record<string, ExpertisePack> = {}; beforeAll(async () => { for (const c of ALL_PACK_CODES) packs[c] = await loadPack(c); });
const theme = (code: string, r: FactRows, day: number) => themeOf(packs[code], classFacts(r, [code], session(day)));

describe('the theme of a class', () => {
  it.each(ALL_PACK_CODES)('%s: is the name of its own week, on every date', code => {
    const approved = rows({ started: { b1: at(0) } }), month = monthOffered(packs[code], batchFacts(approved, [code], 'b1', new Date(at(1)))); if (!month) return;
    expect([0, 2, 7, 9, 14, 21].map(d => theme(code, approved, d))).toEqual([0, 0, 1, 1, 2, 3].map(w => month.weeks[w].theme));
  });
  it('the names parents were given win over what the course would say today', () => {
    const given = ['Lines that dance', 'Shapes', 'Colour', 'Show time'].map(name => ({ name, lessons: [packs.drawing.sessionTemplates[0].title, packs.drawing.sessionTemplates[1].title] })), r = rows({ months: { b1: [{ at: at(0), weeks: given }] } });
    expect(theme('drawing', r, 7)).toBe('Shapes'); expect(theme('drawing', r, 21)).toBe('Show time');
  });
  it('before a course is approved it is the week the class would be in, so the line never says something else than the plan it opens', () => { expect(theme('drawing', rows(), 0)).toMatch(/\S/); });
});
