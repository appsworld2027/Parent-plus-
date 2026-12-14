// W4 (requirement 14.06 Weekly parent communication plan): suggestions only, as drafts; each update is approved per
// child and sent in the app. src/learning/weeklySuggestions.ts is pure. Honest copy: no invented numbers or demand.
// Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack, textGuardError } from '../../src/curriculum';
import type { MonthRoadmap } from '../../src/teaching';
import { weeklySuggestions } from '../../src/learning/weeklySuggestions';

const drawing = getPack('drawing');
const roadmap: MonthRoadmap = { batchId: 'b1', pack: 'drawing', variantId: 'v', curriculumVersion: 1, title: 'Month', weeks: [
  { theme: 'Shapes become characters', templateIds: [], sessions: [{ sessionId: 's1', date: '2026-12-15', time: '10:00', label: 'Tue', minutes: 45, templateId: 't' }] },
  { theme: 'Colour stories', templateIds: [], sessions: [{ sessionId: 's2', date: '2026-12-22', time: '10:00', label: 'Tue', minutes: 45, templateId: 't' }] },
] };

describe('weeklySuggestions (14.06)', () => {
  it('prototype plan: Mon welcome (only with new families), Wed what we explored, Fri one observation per child', () => {
    const s = weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap, newFamilies: true, hasChildren: true, roster: [] });
    expect(s.map(x => [x.day, x.kind, x.text])).toEqual([
      ['Mon', 'welcome', 'Welcome note for new families'],
      ['Wed', 'explored', 'What we explored: Shapes become characters'],
      ['Fri', 'observation', 'One observation per child'],
    ]);
    expect(s.every(x => x.status === 'draft' && x.channel === 'in_app' && x.approvalPerChild)).toBe(true);
  });
  it('picks the roadmap theme of the week being planned', () => {
    expect(weeklySuggestions({ weekStart: '2026-12-21', pack: drawing, roadmap, newFamilies: false, hasChildren: true, roster: [] })
      .find(x => x.kind === 'explored')!.text).toBe('What we explored: Colour stories');
  });
  it('without a roadmap week it falls back to the pack month theme; no new families means no welcome', () => {
    const s = weeklySuggestions({ weekStart: '2027-01-04', pack: drawing, roadmap, newFamilies: false, hasChildren: true, roster: [] });
    expect(s.map(x => x.kind)).toEqual(['explored', 'observation']);
    expect(s[0].text).toBe('What we explored: creativity');
  });
  it('no children: nothing to tell families (empty list)', () => {
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap, newFamilies: true, hasChildren: false, roster: [] })).toEqual([]);
  });
  it('a week start that is not a Monday date is refused', () => {
    expect(() => weeklySuggestions({ weekStart: '2026-12-15', pack: drawing, newFamilies: false, hasChildren: true, roster: [] })).toThrow('Choose the Monday of the week.');
    expect(() => weeklySuggestions({ weekStart: 'next week', pack: drawing, newFamilies: false, hasChildren: true, roster: [] })).toThrow('Choose the Monday of the week.');
  });
  it('honest copy: every suggestion passes the curriculum guard and has no numbers; a theme that fails the guard is not used', () => {
    for (const x of weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap, newFamilies: true, hasChildren: true, roster: [] })) {
      expect(textGuardError(x.text)).toBeNull(); expect(x.text).not.toMatch(/\d/);
    }
    const bad = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme: 'Only 2 seats left, book now!' }] };
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap: bad, newFamilies: false, hasChildren: true, roster: [] })[0].text).toBe('What we explored: creativity');
  });
  it('P126 M1: a theme with an ASCII digit, another script\'s digit or a number word is not used', () => {
    for (const theme of ['Shapes 3', 'Shapes ३', 'Shapes ٣', 'Shapes ３', 'three shapes', 'Twenty colours', 'a dozen dots']) {
      const r = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme }] };
      expect(weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap: r, newFamilies: false, hasChildren: true, roster: [] })[0].text).toBe('What we explored: creativity');
    }
  });
  it('P126 M1: a demand claim in a theme is not used (shared copyClaimError rule)', () => {
    const r = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme: 'Popular with parents' }] };
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap: r, newFamilies: false, hasChildren: true, roster: [] })[0].text).toBe('What we explored: creativity');
  });
  it('L3 public text: a theme with contact details or a child\'s name is not used (shared checkPublicText)', () => {
    for (const theme of ["Ria's colour wheel", 'Shapes with shapes@x.com']) {
      const r = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme }] };
      expect(weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap: r, newFamilies: false, hasChildren: true, roster: ['Ria Sharma'] })[0].text).toBe('What we explored: creativity');
    }
  });
  it('P126 mutation guard: a circled digit is caught only because of NFKC (Shapes ③)', () => {
    const r = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme: 'Shapes ③' }] };
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap: r, newFamilies: false, hasChildren: true, roster: [] })[0].text).toBe('What we explored: creativity');
  });
  it('P126 pack-fallback guard: when the pack theme also fails, the Wednesday item is left out', () => {
    const badPack = { ...drawing, copy: { ...drawing.copy, monthTheme: 'Top 3 tricks' } };
    const r = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme: 'Shapes 3' }] };
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: badPack, roadmap: r, newFamilies: true, hasChildren: true, roster: [] }).map(x => x.kind)).toEqual(['welcome', 'observation']);
  });
  // QA #477 LOW + MEDIUM: pin the pack-theme fallback against the roster, and the roster is a required input.
  it('a pack theme that names a child is not used either (the Wednesday item is left out)', () => {
    const kidPack = { ...drawing, copy: { ...drawing.copy, monthTheme: 'Ria and friends' } };
    const r = { ...roadmap, weeks: [{ ...roadmap.weeks[0], theme: 'Shapes 3' }] };
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: kidPack, roadmap: r, newFamilies: false, hasChildren: true, roster: ['Ria Sharma'] }).map(x => x.kind)).toEqual(['observation']);
    expect(weeklySuggestions({ weekStart: '2026-12-14', pack: kidPack, roadmap: r, newFamilies: false, hasChildren: true, roster: [] })[0].text).toBe('What we explored: Ria and friends');
  });
  it('the roster is required (the child check cannot be silently off)', () => {
    // @ts-expect-error roster is a required input
    expect(() => weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, roadmap, newFamilies: false, hasChildren: true })).toThrow(/roster/);
  });
});
