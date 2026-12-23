// @vitest-environment happy-dom
// V6-SCR-09 Make it yours: V6-ACT-12 to 17 and 19, V6-R-05, 39, 46. The place, size and colour comparison is testing/v6/personalise.spec.ts.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '../../src/v6/look/LookProvider';
import { Personalise } from '../../src/v6/look/Personalise';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { phone.clear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

// The phone's secure storage is native code; here it is a plain map.
const phone = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => phone.get(k) ?? null, setItem: async (k: string, v: string) => { phone.set(k, v); }, removeItem: async (k: string) => { phone.delete(k); } } }));
// The shared drawing stub has no radial gradient (the V6 background glow); it draws nothing here.
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
const saved: Record<string, unknown>[] = [];
const client = (profile: Record<string, unknown>, fail = false) => ({ from: (table: string) => ({
  select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: table === 'coach_profile' ? profile : null, error: null }) }) }),
  upsert: async (row: Record<string, unknown>) => { if (fail) throw new Error('Failed to fetch'); saved.push(row); return { error: null }; },
}) });
const done = vi.fn(), toLibrary = vi.fn();
async function show(profile: Record<string, unknown> = { gender: 'F', expertise: ['drawing'] }, fail = false) {
  saved.length = 0;
  await act(async () => { root.render(<LookProvider client={client(profile, fail)} userId="coach-1"><Personalise onDone={done} onLibrary={toLibrary} /></LookProvider>); });
}
const button = (name: string) => host.querySelector<HTMLElement>(`[aria-label="${name}"], [aria-label^="${name}, "]`)!;
const press = async (name: string) => { await act(async () => { button(name).click(); }); };
const on = (name: string) => button(name).getAttribute('aria-pressed') === 'true';

describe('Make it yours', () => {
  it('shows the V6 words and the choices of the subject taught, with the character’s gender picking only the avatar', async () => {
    await show({ gender: 'M', expertise: ['football'] });
    for (const text of ['Make it yours', 'Avatar', 'Theme', 'Pitch Purple', 'Stadium Green', 'Floodlight', 'Colour palette', 'Lime', 'Text size', 'Writing style and tone', 'Browse the full library', 'Avatars, themes, palettes, fonts and tones for Football', 'Continue to Today', 'Reset to the original look']) expect(host.textContent).toContain(text);
    expect(host.textContent).not.toContain('Studio Peach');
    expect([on('Man, short hair'), on('Pitch Purple'), on('Lime'), on('Medium'), on('Playful'), on('Rounded (default)')]).toEqual([true, true, true, true, true, true]);
  });
  it('each choice shows as chosen and is saved to the coach as a library id', async () => {
    await show();
    await press('Woman, bun'); await press('Peach'); await press('Large'); await press('Friendly'); await press('Classic serif');
    expect([on('Woman, bun'), on('Peach'), on('Large'), on('Friendly'), on('Classic serif')]).toEqual([true, true, true, true, true]);
    expect(Object.assign({}, ...saved)).toMatchObject({ user_id: 'coach-1', avatar_id: 'avatar:f2', palette_id: 'palette:drawing.peach', size_id: 'size:L', tone_id: 'tone:friendly', font_id: 'font:classic' });
  });
  it('a new theme goes back to the first palette, and reset restores the original look', async () => {
    await show();
    await press('Rose'); await press('Ink Night');
    expect([on('Ink Night'), on('Mint')]).toEqual([true, true]);
    await press('Reset to the original look');
    expect([on('Studio Peach'), on('Mint'), on('Woman, long hair')]).toEqual([true, true, true]);
  });
  it('a choice that cannot be sent stays chosen and says so', async () => {
    await show(undefined, true);
    await press('Friendly');
    expect(on('Friendly')).toBe(true);
    expect(host.textContent).toContain('Not saved yet. We will try again.');
  });
  it('Continue to Today and the full library go where V6 says', async () => {
    await show();
    await press('Continue to Today'); await press('Browse the full library');
    expect([done.mock.calls.length, toLibrary.mock.calls.length]).toEqual([1, 1]);
  });
});
