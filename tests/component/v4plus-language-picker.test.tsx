// @vitest-environment happy-dom
// 1.09 language picker in "Make it yours" (English default, Hindi optional). Behind personalisedSpace. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PersonaSettings } from '../../src/space/PersonaSettings';
import { ananya } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Row = { display_name: string; avatar: Record<string, unknown>; theme_key: string | null; coach_type: string | null; language: string; prefs: Record<string, unknown> };
function store(start: Partial<Row> | null, failSave = false) {
  let row: Row = { display_name: '', avatar: {}, theme_key: null, coach_type: null, language: 'en', prefs: {}, ...start };
  const calls: Record<string, unknown>[] = [];
  const client = {
    from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b; b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: row, error: null }).then(res); return b; },
    rpc: async (_n: string, args?: Record<string, unknown>) => {
      const patch = args!.patch as Record<string, unknown>; calls.push(patch);
      if (failSave) return { data: null, error: { message: 'offline' } };
      if ('language' in patch) row = { ...row, language: (patch.language as string | null) ?? 'en' };
      return { data: null, error: null };
    },
  };
  return { client, calls, row: () => row };
}
let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const press = async (l: string) => { const el = q(l); if (!el) throw new Error(`No control "${l}"`); await act(async () => { el.click(); }); await tick(); };
async function mount(s: ReturnType<typeof store>) {
  await act(async () => { root.render(<PersonaSettings client={s.client} userId="coach-ananya" base={{ profileName: 'Ananya Rao', batches: ananya.batches, role: 'owner' }} names={{ roster: [], profileName: 'Ananya Rao' }} />); }); await tick();
}
beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('1.09 language picker', () => {
  it('shows English as the suggested default with both choices, English pressed', async () => {
    await mount(store(null));
    expect(q('Language: English, Suggested')).not.toBeNull();
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Language Hindi')!.getAttribute('aria-pressed')).toBe('false');
    expect(q('Reset language to suggested')).toBeNull();
  });
  it('choosing Hindi saves it, shows it as your choice, and Reset returns to English', async () => {
    const s = store(null); await mount(s);
    await press('Language Hindi');
    expect(s.calls).toEqual([{ language: 'hi' }]);
    expect(host.textContent).toContain('Language saved.');
    expect(q('Language: Hindi (हिन्दी), Your choice')).not.toBeNull();
    expect(q('Language Hindi')!.getAttribute('aria-pressed')).toBe('true');
    await press('Reset language to suggested');
    expect(s.calls[1]).toEqual({ language: null });
    expect(q('Language: English, Suggested')).not.toBeNull();
  });
  it('a failed save shows the error and keeps the saved language', async () => {
    const s = store({ language: 'hi' }, true); await mount(s);
    await press('Language English');
    expect(host.textContent).toContain('Could not save. Try again.');
    expect(q('Language Hindi')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('a stored unsupported language is ignored (English), and the flag off renders nothing', async () => {
    await mount(store({ language: 'fr' }));
    expect(q('Language: English, Suggested')).not.toBeNull();
    act(() => root.unmount()); root = createRoot(host); process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await mount(store({ language: 'hi' }));
    expect(host.textContent).toBe('');
  });
});
