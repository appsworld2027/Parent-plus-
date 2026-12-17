// V4P-W1-21..25: module M2 theme and hero copy (requirements 2.01, 2.04–2.07, 2.10). Contrast is measured, not assumed.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { ACCENTS, contrastRatio, heroCopy, illustrationKey, themeFor, themePreview, V4_THEME } from '../../src/identity';
import { derivePersona } from '../../src/persona';
import { ananya, neha, arjun } from './fixtures';

describe('themeFor', () => {
  it('applies the pack accent from the persona with no extra step (2.01)', () => {
    expect(themeFor(derivePersona({ profileName: ananya.name, batches: ananya.batches })).accent).toBe('#F5C6A2');
    expect(themeFor(derivePersona({ batches: neha.batches })).accent).toBe('#CDBBEB');
    expect(themeFor(derivePersona({ batches: arjun.batches })).accent).toBe('#AEDFC8');
  });
  it('uses the V4 palette on the #0C1722 / #132231 base (2.05)', () => {
    expect(ACCENTS).toEqual({ peach: '#F5C6A2', lavender: '#CDBBEB', mint: '#AEDFC8', gold: '#F2D58A', rose: '#F1B9C7', sky: '#3ABEFF' });
    const t = themeFor({ themeKey: 'sky' });
    expect([t.base, t.surface]).toEqual(['#0C1722', '#132231']);
  });
  it.each(Object.keys(ACCENTS))('text on a %s accent button meets 4.5:1 (2.05)', key => {
    const t = themeFor({ themeKey: key as keyof typeof ACCENTS });
    expect(contrastRatio(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.text, t.base)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.accent, t.base)).toBeGreaterThanOrEqual(3); // accent as large text / icon on the base
  });
  it('contrastRatio matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });
  it('"Return to original look" gives the V4 appearance (2.10)', () => {
    expect(themeFor(null)).toEqual(V4_THEME);
    expect(V4_THEME.key).toBe('v4');
  });
  it('a preview never changes the saved theme until confirmed (2.10)', () => {
    let p = themePreview('peach');
    p = p.preview('mint');
    expect([p.shown, p.saved]).toEqual(['mint', 'peach']);
    expect(p.cancel()).toMatchObject({ shown: 'peach', saved: 'peach' });
    expect(p.confirm()).toMatchObject({ shown: 'mint', saved: 'mint' });
    expect(p.preview(null).shown).toBeNull(); // previewing the original look
  });
});

describe('illustrations and copy', () => {
  it('keys illustrations by pack; unknown pack uses general (2.06)', () => {
    expect(illustrationKey('drawing', 'activity')).toBe('drawing/activity');
    expect(illustrationKey('karate' as 'drawing', 'hero')).toBe('general/hero');
  });
  it('hero: "Hi <first name>", pack headline, "Your classes are ready" (2.04)', () => {
    const persona = derivePersona({ profileName: ananya.name, batches: ananya.batches });
    const h = heroCopy({ persona, pack: getPack('drawing'), coachId: 'coach-ananya', date: '2026-12-14', hasClasses: true });
    expect(h.greeting).toBe('Hi Ananya');
    expect(getPack('drawing').copy.headlines).toContainEqual(h.headline);
    expect(h.status).toBe('Your classes are ready');
  });
  it('no name → "Hi there"; no classes → the add-class-days prompt', () => {
    const persona = derivePersona({ batches: [] });
    const h = heroCopy({ persona, pack: getPack('general'), coachId: 'c', date: '2026-12-14', hasClasses: false });
    expect(h.greeting).toBe('Hi there');
    expect(h.status).toBe('Add your class days to see your next plan');
  });
  it('rotates daily, deterministic per coach and date (2.07)', () => {
    const persona = derivePersona({ profileName: ananya.name, batches: ananya.batches });
    const at = (date: string, coachId = 'coach-ananya') => heroCopy({ persona, pack: getPack('drawing'), coachId, date, hasClasses: true }).headline;
    expect(at('2026-12-14')).toEqual(at('2026-12-14'));
    const week = new Set(['14', '15', '16', '17', '18', '19', '20'].map(d => at(`2026-12-${d}`).join(' ')));
    expect(week.size).toBeGreaterThan(1);
  });
  it('avatar style never changes theme (no gender-driven look)', () => {
    const base = derivePersona({ profileName: ananya.name, batches: ananya.batches });
    for (const style of ['neutral', 'female', 'male'] as const) expect(themeFor({ ...base, avatar: { ...base.avatar, style } })).toEqual(themeFor(base));
  });
});
