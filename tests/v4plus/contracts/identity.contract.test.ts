// W2.11 contract test for module 17 Theme & Persona Engine, theme part (MODULE-CONTRACTS.md section 2, module 17).
// Imports ONLY src/identity/index.ts.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../../src/curriculum';
import { ACCENTS, contrastRatio, heroCopy, themeFor, V4_THEME } from '../../../src/identity';

describe('identity contract', () => {
  it('no persona or an unknown theme key falls back to the V4 foundation theme', () => {
    expect(themeFor(null)).toEqual(V4_THEME);
    expect(themeFor({ themeKey: 'nope' as never })).toEqual(V4_THEME);
  });
  it('every accent theme keeps text on accent at WCAG AA (4.5:1) and changes only the accent (P9)', () => {
    for (const key of Object.keys(ACCENTS) as (keyof typeof ACCENTS)[]) {
      const t = themeFor({ themeKey: key });
      expect(t.key).toBe(key);
      expect(contrastRatio(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
      expect({ base: t.base, surface: t.surface, text: t.text }).toEqual({ base: V4_THEME.base, surface: V4_THEME.surface, text: V4_THEME.text });
    }
  });
  it('avatar presentation never changes the theme', () => {
    expect(themeFor({ themeKey: 'mint', avatar: { style: 'female', prop: 'brush' } })).toEqual(themeFor({ themeKey: 'mint', avatar: { style: 'male', prop: 'ball' } }));
  });
  it('hero copy is deterministic for a coach and date and uses the first name only', () => {
    const input = { persona: { displayName: 'Ananya Rao' }, pack: getPack('drawing'), coachId: 'c1', date: '2026-12-14', hasClasses: true };
    const a = heroCopy(input);
    expect(heroCopy(input)).toEqual(a);
    expect(a.greeting).toContain('Ananya');
    expect(a.greeting).not.toContain('Rao');
    expect(a.headline).toHaveLength(2);
  });
});
