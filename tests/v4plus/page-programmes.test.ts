// 8.06 Programme showcase: "add a programme from my roadmap" (P163). Fictional data only.
import { describe, expect, it } from 'vitest';
import { programmeFromRoadmap, addRoadmapProgramme } from '../../src/coachpage/programmes';
import { validatePageV2, emptyV2 } from '../../src/coachpage/pageV2';

const themes = ['Lines and shapes', 'Colour mixing', 'Shading basics', 'My first picture'];
describe('8.06 programmes from approved roadmap themes', () => {
  it('turns the approved themes into one programme: name from the class group, outcomes from the themes', () => {
    expect(programmeFromRoadmap('Little Strokes Drawing', themes)).toEqual({ name: 'Little Strokes Drawing', outcomes: themes });
  });
  it('nothing approved (null, empty) gives no programme: unapproved plans never reach the public page', () => {
    expect(programmeFromRoadmap('Little Strokes', null)).toBeNull(); expect(programmeFromRoadmap('Little Strokes', [])).toBeNull(); expect(programmeFromRoadmap('Little Strokes', ['  ', ''])).toBeNull();
  });
  it('boundary: at most 5 outcomes of at most 80 characters; blanks and repeats dropped', () => {
    const p = programmeFromRoadmap('A', ['x', 'x', ' ', 'b', 'c', 'd', 'e', 'f', 'g'])!; expect(p.outcomes).toEqual(['x', 'b', 'c', 'd', 'e']);
    expect(programmeFromRoadmap('A', ['y'.repeat(120)])!.outcomes[0].length).toBe(80);
  });
  it('the name is trimmed and cut to 60 characters; an empty class name falls back to "My programme"', () => {
    expect(programmeFromRoadmap('  ' + 'n'.repeat(80), themes)!.name.length).toBe(60); expect(programmeFromRoadmap('   ', themes)!.name).toBe('My programme');
  });
  it('addRoadmapProgramme appends, never duplicates a programme of the same name, and stops at 6', () => {
    const v = emptyV2(); const a = addRoadmapProgramme(v, 'Little Strokes', themes); expect(a.programmes).toHaveLength(1);
    expect(addRoadmapProgramme(a, 'little strokes', themes).programmes).toHaveLength(1);
    const full = { ...v, programmes: Array.from({ length: 6 }, (_, i) => ({ name: 'P' + i, outcomes: [] })) };
    expect(addRoadmapProgramme(full, 'Another', themes).programmes).toHaveLength(6);
    expect(addRoadmapProgramme(v, 'X', null)).toBe(v);
  });
  it('the added programme passes through the same public-text rules: a child name in a theme is refused by validatePageV2', () => {
    const v = addRoadmapProgramme(emptyV2(), 'Little Strokes', ['Fictional Kid draws a tree']);
    expect(validatePageV2(v, ['Fictional Kid'])['programmes.0.outcomes.0']).toBeTruthy();
    expect(validatePageV2(addRoadmapProgramme(emptyV2(), 'Little Strokes', themes), ['Fictional Kid'])).toEqual({});
  });
});
