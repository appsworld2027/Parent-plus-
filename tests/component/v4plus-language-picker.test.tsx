// @vitest-environment happy-dom
// 1.09 / FB18 language multi-select in "Make it yours" (English default; every listed language can be added). Behind personalisedSpace. Fictional data only.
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
      if ('languages' in patch) row = { ...row, prefs: { ...row.prefs, languages: patch.languages } };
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

describe('1.09 language multi-select', () => {
  it('English is selected by default and every language is listed', async () => {
    await mount(store(null));
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Language Hindi')!.getAttribute('aria-pressed')).toBe('false');
    expect(host.querySelectorAll('[aria-label^="Language "]').length).toBe(13);
  });
  it('several languages are saved together on Save; Hindi without English also switches the interface to Hindi', async () => {
    const s = store(null); await mount(s);
    await press('Language Hindi'); await press('Language Tamil');
    expect(s.calls).toEqual([]);
    await press('Save');
    expect(s.calls).toEqual([{ profileSaved: true, languages: ['en', 'hi', 'ta'] }]);
    act(() => root.unmount()); root = createRoot(host);
    const h = store(null); await mount(h);
    await press('Language Hindi'); await press('Language English'); await press('Save');
    expect(h.calls[0]).toEqual({ language: 'hi' });
    expect(h.calls[1]).toEqual({ profileSaved: true, languages: ['hi'] });
  });
  it('saved languages come back selected; an unsaved stored language falls back to the interface language; unknown codes are ignored', async () => {
    await mount(store({ prefs: { languages: ['ta', 'xx', 'bn'] } }));
    expect(q('Language Tamil')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Language Bengali')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('false');
    act(() => root.unmount()); root = createRoot(host);
    await mount(store({ language: 'hi' }));
    expect(q('Language Hindi')!.getAttribute('aria-pressed')).toBe('true');
    act(() => root.unmount()); root = createRoot(host);
    await mount(store({ language: 'fr' }));
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('a failed save shows the error, stays on the edit screen and keeps the chosen languages', async () => {
    const s = store({ language: 'hi' }, true); await mount(s);
    await press('Language English'); await press('Save');
    expect(host.textContent).toContain('Could not save. Try again.');
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
    expect(host.textContent).not.toContain('This is your profile');
  });
  it('the flag off renders nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await mount(store({ language: 'hi' }));
    expect(host.textContent).toBe('');
  });
});
