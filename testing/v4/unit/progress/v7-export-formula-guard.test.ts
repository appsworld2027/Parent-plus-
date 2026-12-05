// V7 gate G7: exported CSV cells that look like spreadsheet formulas are neutralised, so a child's name or note cannot run in the coach's spreadsheet.
import { describe, expect, it } from 'vitest';
import { neutralise, toCsv } from '../../../../src/reports/reportRules';
describe('V7 export formula guard', () => {
  it('G7-EXP-1 every formula-leading character is defused', () => { for (const v of ['=HYPERLINK("x")', '+1', '-1', '@SUM(A1)', '\tx', '\rx']) expect(neutralise(v).startsWith("'")).toBe(true); });
  it('G7-EXP-2 ordinary text and numbers are unchanged', () => { expect(neutralise('Fictional Ria')).toBe('Fictional Ria'); expect(neutralise(-5)).toBe('-5'); });
  it('G7-EXP-3 a whole exported row carries no live formula', () => {
    const csv = toCsv([['Name', 'Note'], ['=cmd|calc', '+1+1']]); expect(csv).not.toMatch(/(^|,|\n)[=+@]/);
  });
});
