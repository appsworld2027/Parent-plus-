// 14.04 Personalised feedback assistant (engine part; MODULE-CONTRACTS module 14). Chips + the coach's own words become a
// draft that goes through the existing draft → per-child approval path. The assistant never adds a judgement the coach did
// not make, never names the child and never sends anything. Fictional data only. Lane L4 (P128).
import { describe, expect, it } from 'vitest';
import { assistDraft, JUDGEMENT_WORDS } from '../../src/observations/assistant';

describe('14.04 feedback assistant', () => {
  it('turns selected chips and the coach words into a draft that always needs per-child approval', () => {
    const d = assistDraft({ chips: ['line control', 'colour use'], words: 'drew a full scene today and chose her own colours' });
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
      const out = assistDraft(c).note.toLowerCase();
      for (const w of JUDGEMENT_WORDS) if (new RegExp(`\\b${w}\\b`).test(out)) expect(c.words.toLowerCase()).toMatch(new RegExp(`\\b${w}\\b`));
    }
    expect(assistDraft({ chips: ['focus'], words: '' }).note).toBe('We worked on: focus.');
  });
  it('chips are areas, not ratings: unknown or duplicate chips are dropped, order kept, at most 6', () => {
    const d = assistDraft({ chips: ['focus', 'Focus', ' focus ', '', 'a', 'b', 'c', 'd', 'e', 'f'], words: 'ok' });
    expect(d.areas).toEqual(['focus', 'a', 'b', 'c', 'd', 'e']);
  });
  it('nothing to say → no draft (empty chips and words), never an invented note', () => {
    expect(assistDraft({ chips: [], words: '   ' })).toMatchObject({ note: '', empty: true, requiresApproval: true });
  });
  it('privacy: the child name or another child is never added; a name the coach typed is flagged for review, not removed silently', () => {
    const d = assistDraft({ chips: ['focus'], words: 'Riya and Kabir shared the paints', others: ['Kabir Shah'], child: 'Riya Rao' });
    expect(d.note).not.toMatch(/Riya Rao/);
    expect(d.warnings).toContain('names another child');
    expect(assistDraft({ chips: ['focus'], words: 'shared the paints', others: ['Kabir Shah'], child: 'Riya Rao' }).warnings).toEqual([]);
  });
  it('words are kept verbatim apart from trimming, a capital first letter and a closing full stop (max 1,000 characters)', () => {
    expect(assistDraft({ chips: [], words: '  loved the story bit!  ' }).note).toBe('Loved the story bit!');
    expect(assistDraft({ chips: [], words: 'x'.repeat(1200) }).note.length).toBe(1001);
  });
});
