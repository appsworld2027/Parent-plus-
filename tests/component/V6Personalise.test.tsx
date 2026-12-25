// @vitest-environment happy-dom
// V6-SCR-09 Make it yours: V6-ACT-12 to 17 and 19, V6-R-05, 46. The place, size and colour comparison is testing/v6/personalise.spec.ts.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Personalise } from '../../src/v6/look/Personalise';
import { coach, mount, on, press, saved, shell, show, text } from './v6LookHarness';

const state = vi.hoisted(() => ({ save: 'saved' }));
// The page frame asks who is signed in (for the date on tab screens); these two screens have no tab bar date.
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('../../src/auth/client', () => ({ supabase: null })); // the frame of every screen shows what waits to be sent
vi.mock('../../src/v6/look/saved', () => ({ useSaveState: () => state.save }));
// The shared drawing stub has no radial gradient or ellipse (V6 glow and beret); they draw nothing here.
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
mount();

describe('Make it yours', () => {
  it('shows the V6 words and the choices of the subject taught, with the character’s gender picking only the avatar', async () => {
    await show(<Personalise />, coach('football', 'M'));
    for (const words of ['Make it yours', 'Avatar', 'Theme', 'Pitch Purple', 'Stadium Green', 'Floodlight', 'Colour palette', 'Lime', 'Text size', 'Writing style and tone', 'Browse the full library', 'Avatars, themes, palettes, fonts and tones for Football', 'Continue to Today', 'Reset to the original look']) expect(text()).toContain(words);
    expect(text()).not.toContain('Studio Peach');
    expect([on('Man, short hair'), on('Pitch Purple'), on('Lime'), on('Medium'), on('Playful'), on('Rounded (default)')]).toEqual([true, true, true, true, true, true]);
  });
  it('each choice shows as chosen and is handed on to be saved as a library id', async () => {
    await show(<Personalise />);
    for (const name of ['Woman, bun', 'Peach', 'Large', 'Friendly', 'Classic serif']) await press(name);
    expect([on('Woman, bun'), on('Peach'), on('Large'), on('Friendly'), on('Classic serif')]).toEqual([true, true, true, true, true]);
    expect(Object.assign({}, ...saved)).toMatchObject({ avatar: 'f2', palette: 'drawing.peach', textSize: 'L', tone: 'friendly', font: 'classic' });
  });
  it('a new theme goes back to the first palette, and reset restores the original look', async () => {
    await show(<Personalise />);
    await press('Rose'); await press('Ink Night');
    expect([on('Ink Night'), on('Mint'), saved.at(-1)]).toEqual([true, true, { theme: 'drawing.ink-night', palette: 'drawing.mint' }]);
    await press('Reset to the original look');
    expect([on('Studio Peach'), on('Mint'), on('Woman, long hair')]).toEqual([true, true, true]);
  });
  it('says when a choice has not reached the account, and nothing when it has', async () => {
    await show(<Personalise />); expect(text()).not.toContain('Not saved yet');
    state.save = 'unsaved'; await press('Friendly');
    expect([on('Friendly'), text().includes('Not saved yet. We will try again.')]).toEqual([true, true]);
    state.save = 'saved';
  });
  it('Continue to Today and the full library go where V6 says', async () => {
    await show(<Personalise />);
    await press('Continue to Today'); await press('Browse the full library');
    expect([shell.tab.mock.calls, shell.go.mock.calls]).toEqual([[['today']], [['library']]]);
  });
});
