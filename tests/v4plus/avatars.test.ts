// W2.1 avatar library (requirements 2.02, 2.03, 2.06; MODULE-CONTRACTS module 17). Pure art data; the <Avatar> component
// only draws these layers. Presentation never changes theme or content; default style is "Not set (neutral)".
import { describe, expect, it } from 'vitest';
import { getPack, type PackCode } from '../../src/curriculum';
import { buildContext, composeFeed } from '../../src/experience';
import { themeFor } from '../../src/identity';
import { activityArt, PROP_BOX, AVATAR_STYLES, AVATAR_STYLE_LABELS, avatarArt, avatarPropFor, avatarStyleOf, PROP_SHAPES, SKIN_TONES } from '../../src/identity/avatars/parts';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from './fixtures';

const LAUNCH: PackCode[] = ['drawing', 'phonetics', 'gymnastics', 'general'];

describe('2.02 avatar library: original SVG illustrations, 3 styles per launch pack', () => {
  it('has exactly the styles neutral, female, male; the default label is "Not set (neutral)"', () => {
    expect([...AVATAR_STYLES]).toEqual(['neutral', 'female', 'male']);
    expect(AVATAR_STYLE_LABELS.neutral).toBe('Not set (neutral)');
  });
  it('every launch pack × style draws vector layers only (no photo, no image, no generated face)', () => {
    for (const code of LAUNCH) for (const style of AVATAR_STYLES) {
      const art = avatarArt({ style, prop: getPack(code).avatarProps[0], accent: '#F5C6A2' });
      expect(art.layers.length).toBeGreaterThan(5);
      for (const l of art.layers) expect(['path', 'circle', 'rect']).toContain(l.kind);
      expect(JSON.stringify(art)).not.toMatch(/https?:|data:|\.png|\.jpe?g|<image/i);
      expect(art.label).toMatch(/^Illustrated coach avatar/);
    }
  });
  it('an unknown or missing style is drawn neutral (fail safe, never inferred)', () => {
    expect(avatarStyleOf(undefined)).toBe('neutral');
    expect(avatarStyleOf('robot')).toBe('neutral');
    expect(avatarStyleOf('female')).toBe('female');
  });
  it('skin tone is a choice with a safe default', () => {
    expect(Object.keys(SKIN_TONES)).toEqual(['light', 'medium', 'deep']);
    const a = avatarArt({ style: 'neutral', prop: 'brush', accent: '#F5C6A2', skin: 'nope' as never });
    const b = avatarArt({ style: 'neutral', prop: 'brush', accent: '#F5C6A2', skin: 'medium' });
    expect(a).toEqual(b);
  });
});

describe('2.03 avatar props come from the pack', () => {
  it('every prop named by a launch pack has its own drawn shape', () => {
    for (const code of LAUNCH) for (const prop of getPack(code).avatarProps) expect(PROP_SHAPES[prop], `${code}:${prop}`).toBeDefined();
  });
  it('a prop not in the pack falls back to the pack\'s first prop', () => {
    expect(avatarPropFor('drawing', 'cone')).toBe('brush');
    expect(avatarPropFor('gymnastics', 'cone')).toBe('cone');
    expect(avatarPropFor('phonetics', undefined)).toBe('letter-card');
  });
  it('the prop changes the drawing (brush vs letter card)', () => {
    const brush = avatarArt({ style: 'neutral', prop: 'brush', accent: '#F5C6A2' });
    const card = avatarArt({ style: 'neutral', prop: 'letter-card', accent: '#F5C6A2' });
    expect(brush.layers).not.toEqual(card.layers);
    expect(brush.label).toContain('brush');
    expect(card.label).toContain('letter card');
  });
});

describe('2.06 illustrations keyed by pack; unknown pack uses general', () => {
  it('an unknown pack falls back to the general prop set', () => {
    expect(avatarPropFor('chess' as PackCode, undefined)).toBe(getPack('general').avatarProps[0]);
  });
  it('an unknown prop draws the general star, never nothing', () => {
    const art = avatarArt({ style: 'neutral', prop: 'mystery', accent: '#AEDFC8' });
    expect(art.layers).toEqual(avatarArt({ style: 'neutral', prop: 'star', accent: '#AEDFC8' }).layers);
  });
});

describe('2.06 activity illustrations keyed by pack', () => {
  it('draws the pack prop on a card tinted with the theme accent; vector only', () => {
    const a = activityArt({ prop: 'letter-card', accent: '#CDBBEB' });
    expect(a.layers[0]).toMatchObject({ kind: 'rect', fill: '#CDBBEB' });
    expect(a.layers.filter(l => l.part === 'prop')).toEqual(PROP_SHAPES['letter-card']);
    expect(a.label).toBe('Illustrated teaching activity with a letter card');
  });
  it('QA: every launch-pack prop fits inside the 160 × 140 activity frame (Neha\'s letter card was clipped)', () => {
    for (const code of LAUNCH) for (const prop of getPack(code).avatarProps) {
      const { offset } = activityArt({ prop, accent: '#CDBBEB' });
      const [x0, y0, x1, y1] = PROP_BOX[prop];
      const at = (x: number, y: number) => [offset.x + x * offset.scale, offset.y + y * offset.scale];
      const [ax, ay] = at(x0, y0), [bx, by] = at(x1, y1);
      expect(ax, `${prop} left`).toBeGreaterThanOrEqual(4); expect(ay, `${prop} top`).toBeGreaterThanOrEqual(4);
      expect(bx, `${prop} right`).toBeLessThanOrEqual(156); expect(by, `${prop} bottom`).toBeLessThanOrEqual(136);
      expect(offset.scale).toBeGreaterThan(0.5);
    }
  });
  it('QA: every prop also fits inside the 230 × 260 avatar frame', () => {
    for (const [prop, [x0, y0, x1, y1]] of Object.entries(PROP_BOX)) {
      expect(x0, prop).toBeGreaterThanOrEqual(0); expect(y0, prop).toBeGreaterThanOrEqual(0);
      expect(x1, prop).toBeLessThanOrEqual(230); expect(y1, prop).toBeLessThanOrEqual(260);
    }
    expect(Object.keys(PROP_BOX).sort()).toEqual(Object.keys(PROP_SHAPES).sort());
  });
  it('an unknown prop draws the general star', () => {
    expect(activityArt({ prop: 'nope', accent: '#AEDFC8' }).layers).toEqual(activityArt({ prop: 'star', accent: '#AEDFC8' }).layers);
  });
});

describe('presentation never changes theme or content', () => {
  it('only the hair layer differs between styles; accent colours stay the same', () => {
    const [n, f, m] = AVATAR_STYLES.map(style => avatarArt({ style, prop: 'brush', accent: '#CDBBEB' }));
    const noHair = (a: typeof n) => a.layers.filter(l => l.part !== 'hair');
    expect(noHair(f)).toEqual(noHair(n));
    expect(noHair(m)).toEqual(noHair(n));
    expect(f.layers.filter(l => l.part === 'hair')).not.toEqual(n.layers.filter(l => l.part === 'hair'));
  });
  it('theme and Today feed are identical whatever avatar style is declared', () => {
    const feeds = AVATAR_STYLES.map(style => {
      const persona = derivePersona({ profileName: ananya.name, batches: ananya.batches, overrides: { avatar: { style, prop: 'brush' } } });
      expect(themeFor(persona)).toEqual(themeFor(derivePersona({ profileName: ananya.name, batches: ananya.batches })));
      const f = composeFeed(buildContext({ coachId: 'c-a', persona, now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions,
        holidays: [], studentCount: 4, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' }));
      return { hero: f.hero, theme: f.theme, sections: f.sections };
    });
    expect(feeds[1]).toEqual(feeds[0]);
    expect(feeds[2]).toEqual(feeds[0]);
  });
});
