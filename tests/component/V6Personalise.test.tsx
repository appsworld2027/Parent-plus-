// @vitest-environment happy-dom
// V6-SCR-09 Make it yours: V6-ACT-12 to 17 and 19, V6-R-05, 46. The place, size and colour comparison is testing/v6/personalise.spec.ts.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Personalise } from '../../src/v6/look/Personalise';
import { button, coach, mount, on, press, saved, shell, show, text } from './v6LookHarness';

const state = vi.hoisted(() => ({ save: 'saved', role: 'owner' }));
// The page frame asks who is signed in (for the date on tab screens); these two screens have no tab bar date.
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { role: state.role } }) }));
vi.mock('../../src/auth/client', () => ({ supabase: null })); // the frame of every screen shows what waits to be sent
vi.mock('../../src/v6/look/saved', () => ({ useSaveState: () => state.save }));
// The shared drawing stub has no radial gradient or ellipse (V6 glow and beret); they draw nothing here.
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
mount();

describe('Make it yours', () => {
  it('shows the V6 words and the choices of the subject taught, with the character’s gender picking only the avatar', async () => {
    await show(<Personalise />, coach('football', 'M'));
    for (const words of ['Make it yours', 'See each change as you tap', 'Avatar', 'Theme and colours', 'Pitch Purple', 'Stadium Green', 'Floodlight', 'Colour palette', 'Lime', 'Writing style and tone', 'Browse the full library', 'Avatars, themes, palettes, fonts and tones for Football', 'Continue to Today', 'Reset to the original look']) expect(text()).toContain(words);
    expect(text()).not.toContain('Studio Peach');
    expect([on('Man, short hair'), on('Pitch Purple'), on('Lime'), on('Playful'), on('Rounded (default)')]).toEqual([true, true, true, true, true]); for (const gone of ['Text size', 'Small', 'Medium', 'Large']) expect(text()).not.toContain(gone); // V6.5 CHG-26, V6-R-72;
  });
  it('each choice shows as chosen and is handed on to be saved as a library id', async () => {
    await show(<Personalise />);
    for (const name of ['Woman, bun', 'Peach', 'Friendly', 'Classic serif']) await press(name);
    expect([on('Woman, bun'), on('Peach'), on('Friendly'), on('Classic serif')]).toEqual([true, true, true, true]);
    expect(Object.assign({}, ...saved)).toMatchObject({ avatar: 'f2', palette: 'drawing.peach', tone: 'friendly', font: 'classic' });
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
  it('opens with a preview that changes with each tap: the greeting, the headline and the avatar (CHG-05)', async () => {
    await show(<Personalise />); const card = () => document.querySelector('[data-testid="v6-look-preview"]')!; expect(card().textContent).toBe('Hi Ananya 👋Little strokes.\nBig imagination.'); const all = () => card().parentElement!.outerHTML, first = all();
    await press('Professional'); expect(card().textContent).toBe('Welcome, Coach AnanyaYour drawing classes,\norganised.'); await press('Woman, bun'); const bun = all(); expect(bun).not.toBe(first); await press('Ink Night'); expect(all()).not.toBe(bun);
  });
  it('each avatar carries its name, and the three groups are titled cards (CHG-06, 26)', async () => {
    await show(<Personalise />); expect(button('Woman, bun').textContent).toContain('Woman, bun'); expect([...document.querySelectorAll('[role=heading][aria-level="3"],h3')].map(e => e.textContent)).toEqual(['Avatar', 'Theme and colours', 'Writing style and tone']);
  });
  it('Profile goes to the coach’s page and Skip to Today (CHG-07, V6-R-65)', async () => {
    await show(<Personalise />); await press('Back to your profile'); await press('Skip to Today'); expect([shell.to.mock.calls, shell.tab.mock.calls]).toEqual([[['profprev']], [['today']]]);
  });
  it('a coach who joined an academy has no page of their own: only Skip', async () => { state.role = 'coach'; await show(<Personalise />); expect([!!button('Back to your profile'), !!button('Skip to Today')]).toEqual([false, true]); state.role = 'owner'; });
  it('a tap keeps the place on the screen: the same scrolling part stays, nothing scrolls it (CHG-10)', async () => {
    await show(<Personalise />); const body = document.querySelector<HTMLElement>('[data-testid="v6-body"]')!; body.scrollTop = 240; for (const name of ['Friendly', 'Ink Night', 'Rose', 'Woman, bun', 'Classic serif']) await press(name);
    expect(document.querySelector('[data-testid="v6-body"]')).toBe(body); expect(body.scrollTop).toBe(240);
  });
});
