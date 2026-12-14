// W2.1 <Avatar> (requirements 2.02, 2.03, 2.06): draws the pure layers from src/identity/avatars/parts.ts as SVG.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../../src/identity/avatars';
import { avatarArt } from '../../src/identity/avatars/parts';

describe('<Avatar> (2.02, 2.03)', () => {
  it('draws one SVG at the asked size with a plain-language label naming the prop', () => {
    const h = renderToStaticMarkup(<Avatar style="female" prop="brush" accent="#F5C6A2" size={120} />);
    expect(h).toContain('<svg');
    expect(h).toMatch(/aria-label="Illustrated coach avatar with a brush/);
    expect(h).toContain('width="120"');
    expect(h).not.toMatch(/<img|https?:/);
  });
  it('draws every layer of the art (paths, circles, rects)', () => {
    const art = avatarArt({ style: 'neutral', prop: 'letter-card', accent: '#CDBBEB' });
    const h = renderToStaticMarkup(<Avatar style="neutral" prop="letter-card" accent="#CDBBEB" size={96} />);
    const count = (t: string) => (h.match(new RegExp(`<${t}[ />]`, 'g')) ?? []).length;
    expect(count('path') + count('circle') + count('rect')).toBe(art.layers.length);
  });
  it('an unknown style is drawn neutral; no gender is guessed', () => {
    expect(renderToStaticMarkup(<Avatar style={'other' as never} prop="cone" accent="#AEDFC8" size={64} />))
      .toBe(renderToStaticMarkup(<Avatar style="neutral" prop="cone" accent="#AEDFC8" size={64} />));
  });
  it('"Return to original look" (v4) shows no artwork at all', () => {
    expect(renderToStaticMarkup(<Avatar style="neutral" prop="brush" accent="#3ABEFF" size={64} plain />)).toBe('');
  });
});
