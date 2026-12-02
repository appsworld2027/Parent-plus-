import { describe, expect, it } from 'vitest';
import { finalizeNote, SKILLS, appendSnippet, readLine, readSkills, setLine, toggleSkill } from '../src/observations/postForm';

describe('Post form text rules (V3 snippets, skills, milestone, try at home)', () => {
  it('PST-01 a snippet is appended after a space and an empty note gets just the snippet', () => {
    expect(appendSnippet('', 'Effort')).toBe('Kept trying today when');
    expect(appendSnippet('Made pots.', 'Confidence')).toBe('Made pots. Tried something new today:');
    expect(appendSnippet('Made pots.', 'Try at home')).toBe('Made pots. At home you could try');
  });
  it('PST-02 skills toggle on and off in one line and read back', () => {
    let note = toggleSkill('Good day.', 'Focus'); expect(note).toBe('Good day.\nSkills: Focus');
    note = toggleSkill(note, 'Sharing'); expect(readSkills(note)).toEqual(['Focus', 'Sharing']);
    note = toggleSkill(note, 'Focus'); expect(readSkills(note)).toEqual(['Sharing']);
    note = toggleSkill(note, 'Sharing'); expect(note).toBe('Good day.'); expect(readSkills(note)).toEqual([]);
  });
  it('PST-03 milestone and try-at-home lines are set, replaced and removed without touching the rest', () => {
    let note = setLine('Good day.', 'Milestone', 'Made a bowl'); expect(note).toBe('Good day.\nMilestone: Made a bowl');
    note = setLine(note, 'Try at home', 'Roll clay'); expect(readLine(note, 'Milestone')).toBe('Made a bowl'); expect(readLine(note, 'Try at home')).toBe('Roll clay');
    note = setLine(note, 'Milestone', 'Made two bowls'); expect(note.split('\n')).toEqual(['Good day.', 'Milestone: Made two bowls', 'Try at home: Roll clay']);
    note = setLine(note, 'Milestone', '   '); expect(note).toBe('Good day.\nTry at home: Roll clay');
  });
  it('PST-04 reading a missing line gives an empty string and the skill list is the V3 list', () => {
    expect(readLine('Hello', 'Milestone')).toBe(''); expect(SKILLS).toEqual(['Colour mixing', 'Fine motor', 'Focus', 'Sharing', 'Confidence', 'Following steps']);
  });
  it('PST-05 a line with a newline in the value cannot inject a second line', () => {
    expect(setLine('Hi', 'Milestone', 'a\nSkills: Hack').split('\n')).toEqual(['Hi', 'Milestone: a Skills: Hack']);
  });
  it('PST-06 respects the 10,000 character limit by refusing to grow past it', () => {
    const big = 'x'.repeat(10_000); expect(appendSnippet(big, 'Effort')).toBe(big); expect(toggleSkill(big, 'Focus')).toBe(big);
  });
});
describe('empty note', () => { it('PST-07 the first line in an empty note has no leading blank line', () => { expect(setLine('', 'Milestone', 'x')).toBe('Milestone: x'); expect(toggleSkill('', 'Focus')).toBe('Skills: Focus'); }); });

describe('raw editing, trimmed on save', () => {
  it('PST-08 setLine keeps a trailing space while editing; finalizeNote trims and drops empty lines', () => {
    const note = setLine('Hi', 'Milestone', 'Made a '); expect(readLine(note, 'Milestone')).toBe('Made a ');
    expect(finalizeNote(`${note}\nTry at home:   \nSkills: Focus `)).toBe('Hi\nMilestone: Made a\nSkills: Focus');
  });
  it('PST-09 known limit: a note line that starts with a field label is read as that field', () => {
    expect(readLine('Skills: tried hard', 'Skills')).toBe('tried hard');
  });
});
