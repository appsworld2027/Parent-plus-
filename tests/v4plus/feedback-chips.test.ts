// W4 (requirements 14.02 Quick feedback suggestions, 14.03 Session-specific prompts, 15.03 Preconfigured feedback
// workspace; 14.04 no judgement added). src/observations/chips.ts is pure. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildPlan } from '../../src/teaching';
import { feedbackChips, feedbackPrompts, feedbackTemplate, feedbackWorkspace, MAX_CHIPS } from '../../src/observations/chips';

const drawing = getPack('drawing'); const phonetics = getPack('phonetics');
const plan = buildPlan({ pack: drawing, minutes: 45, ageBand: '6-8' }); // observe: line control, use of shapes, confidence

describe('feedbackChips (14.02, 14.03)', () => {
  it('14.02: without a plan, chips are the pack observation dimensions in pack order', () => {
    expect(feedbackChips(drawing)).toEqual(['confidence', 'line control', 'colour use', 'imagination', 'focus']);
  });
  it('14.03: with an approved plan, its observation areas come first; no duplicates (case-insensitive)', () => {
    expect(feedbackChips(drawing, plan)).toEqual(['line control', 'use of shapes', 'confidence', 'colour use', 'imagination', 'focus']);
    expect(feedbackChips(drawing, { ...plan, observe: ['Line Control', ' confidence ', ''] })).toEqual(['Line Control', 'confidence', 'colour use', 'imagination', 'focus']);
  });
  it('a plan from another pack is ignored (pack chips only)', () => {
    expect(feedbackChips(phonetics, plan)).toEqual(phonetics.observationDimensions);
  });
  it('caps the number of chips so the screen stays calm', () => {
    const many = { ...plan, observe: Array.from({ length: 12 }, (_, i) => `area ${i}`) };
    expect(feedbackChips(drawing, many)).toHaveLength(MAX_CHIPS);
  });
});

describe('feedbackPrompts (14.03)', () => {
  it('with a plan, prompts name the class and its first three areas', () => {
    expect(feedbackPrompts(drawing, plan)).toEqual([
      'What did you notice about line control in "From shapes to characters"?',
      'What did you notice about use of shapes in "From shapes to characters"?',
      'What did you notice about confidence in "From shapes to characters"?',
    ]);
  });
  it('without a plan, prompts use the first three pack dimensions', () => {
    expect(feedbackPrompts(drawing)).toEqual(['What did you notice about confidence today?', 'What did you notice about line control today?', 'What did you notice about colour use today?']);
  });
});

describe('feedbackTemplate (14.04, 15.03): the coach\'s words, never a judgement the coach did not make', () => {
  it('lists the chosen areas neutrally and keeps the coach words as written', () => {
    expect(feedbackTemplate(['line control', 'confidence'], 'Drew a cat with steady lines.', feedbackChips(drawing, plan))).toBe('Focus today: line control, confidence. Drew a cat with steady lines.');
  });
  it('without coach words there is no draft (nothing is invented)', () => {
    expect(feedbackTemplate(['line control'], '   ', feedbackChips(drawing))).toBeNull();
  });
  it('areas that are not chips are dropped; no areas means coach words only', () => {
    expect(feedbackTemplate(['genius', 'focus'], 'Worked well.', feedbackChips(drawing))).toBe('Focus today: focus. Worked well.');
    expect(feedbackTemplate([], 'Worked well.', feedbackChips(drawing))).toBe('Worked well.');
  });
  it('P126 M2: invisible, punctuation-only or emoji-only "words" count as no words (no draft)', () => {
    const chips = feedbackChips(drawing);
    for (const w of ['\u200b', '\u2060', '\u00ad', '...', '!!', '🎨', '👍🏽', '\u200b🎨\u2060', '\ufe0f', '— –']) expect(feedbackTemplate(['colour use'], w, chips)).toBeNull();
    expect(feedbackTemplate(['colour use'], 'Mixed 2 colours 🎨', chips)).toBe('Focus today: colour use. Mixed 2 colours 🎨');
  });
  it('P126 mutation guard: the Hangul filler U+3164 is a letter but Default_Ignorable, so it is not a word', () => {
    expect(feedbackTemplate(['focus'], '\u3164', feedbackChips(drawing))).toBeNull();
    expect(feedbackTemplate(['focus'], '\u3164\u3164 \u115f', feedbackChips(drawing))).toBeNull();
  });
  it('generated text contains no praise or rating words of its own', () => {
    const t = feedbackTemplate(feedbackChips(drawing, plan), 'Note.', feedbackChips(drawing, plan))!;
    expect(t.replace('Note.', '')).not.toMatch(/excellent|great|good|poor|best|star|\d+\s*\/\s*\d+|%/i);
  });
});

describe('feedbackWorkspace (15.03)', () => {
  it('bundles chips and prompts for the session, ready with nothing typed', () => {
    expect(feedbackWorkspace(drawing, plan)).toEqual({ chips: feedbackChips(drawing, plan), prompts: feedbackPrompts(drawing, plan), fromPlan: true });
    expect(feedbackWorkspace(drawing).fromPlan).toBe(false);
  });
});
