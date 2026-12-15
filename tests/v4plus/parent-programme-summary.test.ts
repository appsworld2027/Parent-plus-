// Parent-engagement lane (13.10): the parent-friendly programme summary the family reads in the app. Approved themes only (the
// parent path RPC returns the approved version); no child names, counts, dates, contacts or links.
import { describe, expect, it } from 'vitest';
import { parentProgrammeSummary } from '../../src/parent/programmeSummary';
import { approveRoadmapPath } from '../../src/teachingpath/bridge';
import { emptyPath } from '../../src/teachingpath/path';
import { programmeSummary } from '../../src/teachingpath/bridge';
import { getPack } from '../../src/curriculum';

const st = (name: string) => ({ name, when: 'Weeks 1-2', acts: ['a'], signs: ['s'] });
describe('parentProgrammeSummary', () => {
  it('lists the approved themes in order', () => {
    expect(parentProgrammeSummary([st('Lines and shapes'), st('Shading'), st('Colour mixing')])).toBe('This month we explore: Lines and shapes, Shading, Colour mixing.');
  });
  it('is the same sentence the coach side builds from the approved path (one wording, 13.10)', () => {
    const roadmap = { batchId: 'b1', pack: 'drawing', variantId: 'v', curriculumVersion: 1, title: 'Month', weeks: [{ theme: 'Lines', templateIds: [], sessions: [] }, { theme: 'Shapes', templateIds: [], sessions: [] }] } as never;
    const p = approveRoadmapPath(emptyPath('b1'), roadmap, getPack('drawing'), new Date('2026-12-15T10:00:00Z')).path;
    expect(parentProgrammeSummary(p.versions[p.versions.length - 1].stages)).toBe(programmeSummary(p));
  });
  it('empty, blank or missing themes give null (no card)', () => {
    expect(parentProgrammeSummary([])).toBeNull(); expect(parentProgrammeSummary([st('  '), st('')])).toBeNull();
    expect(parentProgrammeSummary(undefined)).toBeNull(); expect(parentProgrammeSummary(null)).toBeNull();
  });
  it('trims, collapses spaces, drops duplicates (any case) and caps at 6 themes', () => {
    expect(parentProgrammeSummary([st('  Lines   and shapes '), st('lines and shapes'), st('Shading')])).toBe('This month we explore: Lines and shapes, Shading.');
    const many = parentProgrammeSummary(Array.from({ length: 9 }, (_, i) => st(`Theme ${String.fromCharCode(65 + i)}`)))!;
    expect(many.split(',').length).toBe(6); expect(many).not.toContain('Theme G');
  });
  it('privacy: a theme carrying an email, link or phone number is dropped, never shown to families', () => {
    expect(parentProgrammeSummary([st('Lines'), st('Call 98765 43210'), st('mail a@b.co'), st('see www.example.com'), st('Shading')])).toBe('This month we explore: Lines, Shading.');
    expect(parentProgrammeSummary([st('a@b.co')])).toBeNull();
  });
  it('a very long theme name is cut to 60 characters', () => {
    const s = parentProgrammeSummary([st('x'.repeat(100))])!; expect(s).toBe(`This month we explore: ${'x'.repeat(60)}.`);
  });
});
