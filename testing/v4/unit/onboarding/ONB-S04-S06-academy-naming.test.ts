// ONB-S04, S05, S06 (not separately approved, AI-drafted): academy naming engine and the "Other" subject rules. Fictional names only.
import { describe, expect, it } from 'vitest';
import { ACADEMY_NAME_MAX, NAMING_CONFIG, OTHER_SUBJECT_MAX_CHARS, OTHER_SUBJECT_MIN_CHARS, SUBJECT_LIMIT, buildAcademyNames, firstNameFor, validateOtherSubject } from '../../../../src/onboarding/academyNaming';

const names = (fullName: string, subjects: string[]) => buildAcademyNames({ fullName, subjects });

describe('ONB-S04 naming for 1, 2, 3, 4+ subjects', () => {
  it('limit is one constant', () => { expect(SUBJECT_LIMIT).toBe(3); expect(NAMING_CONFIG.subjectLimit).toBe(SUBJECT_LIMIT); });
  it('1 subject', () => {
    const r = names('Priya', ['Drawing']);
    expect(r.default).toBe("Priya's Drawing Classes");
    expect(r.alternates).toEqual(["Priya's Drawing Academy", "Priya's Drawing Studio"]);
  });
  it('2 subjects joined with &', () => { expect(names('Priya', ['Music', 'Dance']).default).toBe("Priya's Music & Dance Classes"); });
  it('3 subjects joined with commas and "and"', () => {
    const r = names('Priya', ['Music', 'Drawing', 'Gymnastics']);
    expect(r.default).toBe("Priya's Music, Drawing and Gymnastics Classes");
    expect(r.alternates).toEqual(["Priya's Music, Drawing and Gymnastics Academy", "Priya's Music, Drawing and Gymnastics Studio"]);
  });
  it('more than 3 falls back to coaching names', () => {
    const r = names('Priya', ['Music', 'Drawing', 'Gymnastics', 'Chess']);
    expect(r.default).toBe("Priya's Coaching Classes");
    expect(r.alternates).toEqual(["Priya's Coaching Academy", "Priya's Academy"]);
    expect(names('Priya', ['A1', 'B1', 'C1', 'D1', 'E1']).default).toBe("Priya's Coaching Classes");
  });
  it('always the default plus exactly 2 alternates, all distinct', () => {
    for (const s of [['Drawing'], ['Music', 'Dance'], ['Music', 'Drawing', 'Yoga'], ['a1', 'b1', 'c1', 'd1']]) {
      const r = names('Priya', s); expect(r.alternates).toHaveLength(2); expect(new Set(r.all).size).toBe(3); expect(r.all[0]).toBe(r.default);
    }
  });
  it('Tuitions is offered only for academic subjects, and the subject word is identical in all three', () => {
    const maths = names('Priya', ['Maths']);
    expect(maths.all).toEqual(["Priya's Maths Classes", "Priya's Maths Academy", "Priya's Maths Tuitions"]);
    for (const s of [['Drawing'], ['Chess'], ['Music', 'Dance'], ['Maths', 'Drawing']]) expect(names('Priya', s).all.join('|')).not.toMatch(/Tuitions/);
    expect(names('Priya', ['Maths', 'Phonetics']).all[2]).toBe("Priya's Maths & Phonetics Tuitions");
    for (const s of [['Drawing'], ['Maths'], ['Music', 'Dance']]) { const w = s.join(' & '); for (const n of names('Priya', s).all) expect(n).toContain(w); }
  });
  it('an academic typed "Other" subject counts as academic, case-insensitively', () => { expect(names('Priya', ['science']).all[2]).toMatch(/Tuitions$/); });
  it('no subject gives a usable name', () => { expect(names('Priya', []).default).toBe("Priya's Coaching Classes"); expect(names('Priya', ['  ', '']).default).toBe("Priya's Coaching Classes"); });
  it('duplicate subjects collapse', () => { expect(names('Priya', ['Music', 'music', 'Music']).default).toBe("Priya's Music Classes"); });
});

describe('ONB-S05 first-name handling', () => {
  it('first word of 2+ letters', () => {
    expect(firstNameFor('S. Kumar')).toBe('Kumar'); expect(firstNameFor('Anitha S')).toBe('Anitha'); expect(firstNameFor('  Priya   Rao  ')).toBe('Priya');
    expect(firstNameFor('A B C Dev')).toBe('Dev'); expect(firstNameFor('R.K. Narayan')).toBe('Narayan');
  });
  it('names ending in s have no doubled s', () => {
    expect(names('Charles', ['Drawing']).default).toBe("Charles' Drawing Classes");
    expect(names('Anitha S', ['Drawing']).default).toBe("Anitha's Drawing Classes");
    expect(names('James', ['Drawing']).default).not.toMatch(/s's/);
  });
  it('initials only, empty or symbols fall back to "My"', () => {
    for (const n of ['S', 'S. K.', '', '   ', '12', '😀😀']) expect(names(n, ['Drawing']).default).toBe('My Drawing Classes');
    expect(firstNameFor('S.')).toBe('');
  });
  it('very long names are cut so the whole name stays within 60 characters, never blank', () => {
    const long = 'A'.repeat(80);
    for (const s of [['Drawing'], ['Music', 'Dance'], ['Music', 'Drawing', 'Gymnastics'], ['a1', 'b1', 'c1', 'd1']]) {
      for (const n of names(long, s).all) { expect(n.length).toBeLessThanOrEqual(ACADEMY_NAME_MAX); expect(n.trim().length).toBeGreaterThan(5); }
    }
    expect(ACADEMY_NAME_MAX).toBe(60);
  });
  it('very long subject words fall back instead of overflowing', () => {
    const big = ['X'.repeat(30), 'Y'.repeat(30), 'Z'.repeat(30)];
    for (const n of names('Priya', big).all) expect(n.length).toBeLessThanOrEqual(60);
  });
  it('non-Latin names stay intact', () => {
    expect(names('प्रिया', ['Drawing']).default).toBe("प्रिया's Drawing Classes");
    expect(names('李明', ['Drawing']).default).toBe("李明's Drawing Classes");
    expect(firstNameFor('प्रिया शर्मा')).toBe('प्रिया');
  });
  it('trims and uses single spaces; capitalises the first letter', () => {
    expect(names('  priya   rao ', ['  Music ', 'Dance  ']).default).toBe("Priya's Music & Dance Classes");
    for (const n of names('  Priya  ', [' Drawing  ']).all) expect(n).not.toMatch(/\s\s|^\s|\s$/);
  });
  it('strips emoji and symbols from the name; keeps hyphen and apostrophe', () => {
    expect(firstNameFor('Priya😀')).toBe('Priya'); expect(firstNameFor("D'Souza")).toBe("D'Souza"); expect(firstNameFor('Anne-Marie')).toBe('Anne-Marie');
  });
});

describe('ONB-S06 the "Other" subject', () => {
  const ok = (raw: string, existing: string[] = []) => validateOtherSubject(raw, existing);
  it('blank and whitespace are rejected', () => { expect(ok('').ok).toBe(false); expect(ok('   ').ok).toBe(false); });
  it('2 to 30 characters accepted and trimmed', () => {
    expect(OTHER_SUBJECT_MIN_CHARS).toBe(2); expect(OTHER_SUBJECT_MAX_CHARS).toBe(30);
    expect(ok('a').ok).toBe(false); expect(ok(' ab ')).toEqual({ ok: true, value: 'ab' });
    expect(ok('x'.repeat(30))).toEqual({ ok: true, value: 'x'.repeat(30) }); expect(ok('x'.repeat(31)).ok).toBe(false);
    expect(ok('  ' + 'x'.repeat(30) + '  ').ok).toBe(true);
  });
  it('inner spaces collapse', () => { expect(ok('Kids   Yoga')).toEqual({ ok: true, value: 'Kids Yoga' }); });
  it('duplicates are rejected in any case, against chips and earlier entries', () => {
    expect(ok('drawing', ['Drawing']).ok).toBe(false); expect(ok(' DRAWING ', ['Drawing']).ok).toBe(false); expect(ok('Kathak', ['Drawing', 'kathak']).ok).toBe(false);
    expect(ok('Kathak', ['Drawing']).ok).toBe(true);
  });
  it('emoji are rejected everywhere, consistently', () => {
    expect(ok('😀').ok).toBe(false); expect(ok('😀😀').ok).toBe(false); expect(ok('Art 🎨').ok).toBe(false); expect(ok('1️⃣').ok).toBe(false);
  });
  it('must contain a letter or digit; markup characters rejected', () => {
    expect(ok('--').ok).toBe(false); expect(ok('&&').ok).toBe(false); expect(ok('<b>').ok).toBe(false); expect(ok('a<script>').ok).toBe(false);
  });
  it('counts characters, not UTF-16 units', () => { expect(ok('प्रिया').ok).toBe(true); expect(ok('李'.repeat(30)).ok).toBe(true); expect(ok('李'.repeat(31)).ok).toBe(false); });
  it('rejections carry a calm message', () => { for (const r of [ok(''), ok('a'), ok('😀')]) if (!r.ok) expect(r.error.length).toBeGreaterThan(5); });
  it('non-string input does not throw', () => { expect(ok(undefined as unknown as string).ok).toBe(false); });
});
