// @vitest-environment happy-dom
// V6-SCR-31 Library: V6-ACT-12 to 18, V6-R-05. The place, size and colour comparison is testing/v6/library.spec.ts.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Library } from '../../src/v6/look/Library';
import { LookProvider } from '../../src/v6/look/LookProvider';

const phone = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => phone.get(k) ?? null, setItem: async (k: string, v: string) => { phone.set(k, v); }, removeItem: async (k: string) => { phone.delete(k); } } }));
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { phone.clear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

const saved: Record<string, unknown>[] = [];
const client = (profile: Record<string, unknown>) => ({ from: (table: string) => ({
  select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: table === 'coach_profile' ? profile : null, error: null }) }) }),
  upsert: async (row: Record<string, unknown>) => { saved.push(row); return { error: null }; },
}) });
const back = vi.fn();
async function show(profile: Record<string, unknown> = { gender: 'F', expertise: ['drawing'] }) {
  saved.length = 0;
  await act(async () => { root.render(<LookProvider client={client(profile)} userId="coach-1"><Library onBack={back} coachName="Ananya" /></LookProvider>); });
}
const button = (name: string) => host.querySelector<HTMLElement>(`[aria-label="${name}"], [aria-label^="${name}, "]`)!;
const press = async (name: string) => { await act(async () => { button(name).click(); }); };
const on = (name: string) => button(name).getAttribute('aria-pressed') === 'true';

describe('Library', () => {
  it('opens on the avatars of the subject taught', async () => {
    await show();
    for (const text of ['Library', 'Drawing · same set every time', 'Avatars', 'Themes', 'Colours', 'Fonts & tone', 'Illustrated, generic and never a likeness. Drawing outfit and accessory.', 'Neutral, beanie', 'Other subjects get their own outfit and props automatically.']) expect(host.textContent).toContain(text);
    await press('Man, beard'); expect([on('Man, beard'), saved.at(-1)?.avatar_id]).toEqual([true, 'avatar:m2']);
  });
  it('themes and colours are those of the subject, and can be chosen', async () => {
    await show({ gender: 'M', expertise: ['phonetics'] });
    await press('Themes');
    expect(host.textContent).toContain('Chosen by what you teach, not by who you are.');
    expect(host.textContent).toContain('Fits: Reading and stories');
    expect(host.textContent).not.toContain('Studio Peach');
    await press('Story Corner'); expect(on('Story Corner')).toBe(true);
    await press('Colours');
    expect(host.textContent).toContain('Five colour pairs for Phonetics. Contrast is checked for you.');
    await press('Aqua'); expect([on('Aqua'), saved.at(-1)?.palette_id]).toEqual([true, 'palette:phonetics.aqua']);
  });
  it('fonts and tone show a sample of each and save the choice', async () => {
    await show();
    await press('Fonts & tone');
    for (const text of ['Font style', 'The quick brown fox teaches drawing.', 'Tone', 'Hi Ananya 👋 · Little strokes. Big imagination.', 'Hello, Ananya · Teach drawing, with ease.', 'Welcome, Coach Ananya · Your drawing classes, organised.']) expect(host.textContent).toContain(text);
    await press('Professional'); await press('Clean sans');
    expect([on('Professional'), on('Clean sans')]).toEqual([true, true]);
  });
  it('Back goes back', async () => { await show(); await press('Back'); expect(back).toHaveBeenCalled(); });
});
