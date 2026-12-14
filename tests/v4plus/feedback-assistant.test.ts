// 14.04 Personalised feedback assistant (engine part; MODULE-CONTRACTS module 14). Chips + the coach's own words become a
// draft that goes through the existing draft → per-child approval path. The assistant never adds a judgement the coach did
// not make, never names the child and never sends anything. Fictional data only. Lane L4 (P128).
import { describe, expect, it } from 'vitest';
import { assistDraft, JUDGEMENT_WORDS, namesOtherChild } from '../../src/observations/assistant';

const K = ['line control', 'colour use', 'confidence', 'focus', 'imagination', 'a', 'b', 'c', 'd', 'e', 'f'];
describe('14.04 feedback assistant', () => {
  it('turns selected chips and the coach words into a draft that always needs per-child approval', () => {
    const d = assistDraft({ known: K, chips: ['line control', 'colour use'], words: 'drew a full scene today and chose her own colours' });
    expect(d.note).toBe('Drew a full scene today and chose her own colours.\nWe worked on: line control, colour use.');
    expect(d.areas).toEqual(['line control', 'colour use']);
    expect(d.requiresApproval).toBe(true);
    expect(d.status).toBe('draft');
  });
  it('never adds a judgement: every judgement word in the draft is one the coach wrote', () => {
    const cases = [
      { chips: ['confidence'], words: 'tried the shapes on her own' },
      { chips: ['focus', 'imagination'], words: '' },
      { chips: ['line control'], words: 'excellent control of the pencil' },
      { chips: [], words: 'needs more time with blending' },
    ];
    for (const c of cases) {
      const out = assistDraft({ ...c, known: K }).note.toLowerCase();
      for (const w of JUDGEMENT_WORDS) if (new RegExp(`\\b${w}\\b`).test(out)) expect(c.words.toLowerCase()).toMatch(new RegExp(`\\b${w}\\b`));
    }
    expect(assistDraft({ known: K, chips: ['focus'], words: '' }).note).toBe('We worked on: focus.');
  });
  it('chips are areas, not ratings: unknown or duplicate chips are dropped, order kept, at most 6', () => {
    const d = assistDraft({ known: K, chips: ['focus', 'Focus', ' focus ', '', 'a', 'b', 'c', 'd', 'e', 'f'], words: 'ok' });
    expect(d.areas).toEqual(['focus', 'a', 'b', 'c', 'd', 'e']);
  });
  it('nothing to say → no draft (empty chips and words), never an invented note', () => {
    expect(assistDraft({ known: K, chips: [], words: '   ' })).toMatchObject({ note: '', empty: true, requiresApproval: true });
  });
  it('privacy: the child name or another child is never added; a name the coach typed is flagged for review, not removed silently', () => {
    const d = assistDraft({ known: K, chips: ['focus'], words: 'Riya and Kabir shared the paints', others: ['Kabir Shah'], child: 'Riya Rao' });
    expect(d.note).not.toMatch(/Riya Rao/);
    expect(d.warnings).toContain('names another child');
    expect(assistDraft({ known: K, chips: ['focus'], words: 'shared the paints', others: ['Kabir Shah'], child: 'Riya Rao' }).warnings).toEqual([]);
  });
  it('words are kept verbatim apart from trimming, a capital first letter and a closing full stop (max 1,000 characters)', () => {
    expect(assistDraft({ known: K, chips: [], words: '  loved the story bit!  ' }).note).toBe('Loved the story bit!');
    expect(assistDraft({ known: K, chips: [], words: 'x'.repeat(1200) }).note.length).toBe(1001);
  });
});

// QA P126 review of #464. Repros as tests, shown failing on 41ff7538.
describe('14.04 hardening (QA #464)', () => {
  const known = ['line control', 'colour use', 'focus', 'confidence'];
  it('MEDIUM: only chips from the pack\'s known areas are kept; a name or a judgement typed as a chip never reaches the draft', () => {
    const d = assistDraft({ chips: ['Kabir Shah', 'great work', 'Focus'], words: '', known, others: ['Kabir Shah'], child: 'Riya Rao' });
    expect(d.areas).toEqual(['focus']);
    expect(d.note).toBe('We worked on: focus.');
    expect(assistDraft({ chips: ['focus'], words: '' }).areas).toEqual([]);          // no known list → no chips (fail closed)
  });
  it('LOW: invisible characters alone are not words', () => {
    expect(assistDraft({ chips: [], words: '​‍﻿ ', known })).toMatchObject({ note: '', empty: true });
  });
  it('LOW: another child is flagged in the whole draft, including accented, zero-width and look-alike spellings', () => {
    for (const words of ['Kábir shared the paints', 'Kab​ir shared the paints', 'KABIR shared the paints'])
      expect(assistDraft({ chips: [], words, known, others: ['Kabir Shah'], child: 'Riya Rao' }).warnings).toContain('names another child');
    expect(assistDraft({ chips: [], words: 'shared the paints', known, others: ['Kabir Shah'], child: 'Riya Rao' }).warnings).toEqual([]);
  });
});

// P147 on #474 (L11 save path): the six inputs that leaked through the V4 check give a warning with the shared name key.
describe('14.04 shared name key (P147, #474)', () => {
  it('another child named by a 2-letter part, any case, a plural, a hidden character or an accent → warning', () => {
    for (const words of ['Om helped today', 'OM helped', 'shared with Kabirs', 'shared with Kab\u200bir', 'shared with Kábir', 'Kabir Mehta helped'])
      expect(assistDraft({ chips: [], words, child: 'Ria Sharma', others: ['Om Rao', 'Kabir Mehta'] }).warnings, words).toEqual(['names another child']);
  });
});

// D-V4P-L11-08 (P125, PROVISIONAL): the child's own name tokens are subtracted before the other-child check, so a shared
// surname or first name does not block that child's own note; the other child's own parts still do.
describe('14.04 shared name parts (D-V4P-L11-08)', () => {
  it('a surname or first name shared with another child does not flag this child\'s own note', () => {
    expect(assistDraft({ chips: [], words: 'Sharma family practised at home', child: 'Ria Sharma', others: ['Tara Sharma'] }).warnings).toEqual([]);
    expect(assistDraft({ chips: [], words: 'Ria drew a calm spiral', child: 'Ria Sharma', others: ['Ria Kapoor'] }).warnings).toEqual([]);
  });
  it('the other child\'s own name part is still flagged', () => {
    expect(assistDraft({ chips: [], words: 'Tara helped today', child: 'Ria Sharma', others: ['Tara Sharma'] }).warnings).toEqual(['names another child']);
    expect(assistDraft({ chips: [], words: 'Drew with Kapoor', child: 'Ria Sharma', others: ['Ria Kapoor'] }).warnings).toEqual(['names another child']);
  });
  it('namesOtherChild is the one shared rule (exported for the L11 studio save)', () => {
    expect(namesOtherChild('Sharma family practised', 'Ria Sharma', ['Tara Sharma'])).toBe(false);
    expect(namesOtherChild('Om helped today', 'Ria Sharma', ['Om Rao'])).toBe(true);
    expect(namesOtherChild('anything', 'Ria Sharma', [])).toBe(false);
  });
});
