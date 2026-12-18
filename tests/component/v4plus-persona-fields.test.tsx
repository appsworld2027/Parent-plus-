// @vitest-environment happy-dom
// VIS-B persona teaching fields (Style, Age group, Teaching mode) in Persona settings "Make it yours" (requirements 1.10 personalisation controls, 2.08 avatar customisation, 2.10 theme
// preview and reset; W2.14 / 1.05 declared coach type). Compared with the V4+ prototype route 'settings'. Behind the
// personalisedSpace flag (default off). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PersonaSettings } from '../../src/space/PersonaSettings';
import { ananya } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Row = { display_name: string; avatar: Record<string, unknown>; theme_key: string | null; coach_type: string | null; prefs: Record<string, unknown> };
const USER = 'coach-ananya';
const base = { profileName: 'Ananya Rao', batches: ananya.batches, role: 'owner' as const };

// In-memory stand-in for the persona store: applies coach_persona_save patches like the candidate SQL does.
function fakeStore(start: Partial<Row> | null, opts: { failRead?: boolean; failSave?: boolean } = {}) {
  let row: Row | null = start ? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {}, ...start } : null;
  const calls: Record<string, unknown>[] = [];
  const client = {
    from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
      b.then = (res: (r: unknown) => unknown) => Promise.resolve(opts.failRead ? { data: null, error: { message: 'offline' } } : { data: row, error: null }).then(res); return b; },
    rpc: async (_name: string, args?: Record<string, unknown>) => {
      const patch = args!.patch as Record<string, unknown>; calls.push(patch);
      if (opts.failSave) return { data: null, error: { message: 'offline' } };
      const r: Row = row ?? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {} };
      const prefs = { ...r.prefs };
      for (const [k, v] of Object.entries(patch)) {
        if (k === 'displayName') r.display_name = (v as string) ?? '';
        else if (k === 'avatar') r.avatar = (v as Record<string, unknown>) ?? {};
        else if (k === 'themeKey') r.theme_key = v as string | null;
        else { const key = k === 'declaredCoachType' ? 'coachType' : k; if (v === null) delete prefs[key]; else prefs[key] = v; }
      }
      row = { ...r, prefs }; return { data: null, error: null };
    },
  };
  return { client, calls, row: () => row };
}

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
async function mount(store: ReturnType<typeof fakeStore>) {
  await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={base} names={{ roster: [], profileName: 'Ananya Rao' }} />); }); await tick();
}

beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });
const label = (l: string) => host.querySelector(`[aria-label^="${l}: "]`)?.getAttribute('aria-label');

describe('PersonaSettings teaching fields (VIS-B, FB18 rows)', () => {
  it('unset: every row reads Not set (neutral), nothing is saved on load, and the helper note is gone', async () => {
    const st = fakeStore(null); await mount(st);
    expect(label('Style')).toBe('Style: Not set (neutral)');
    expect(label('Age group')).toBe('Age group: Not set (neutral)');
    expect(label('Teaching mode')).toBe('Teaching mode: Not set (neutral)');
    expect(st.calls).toEqual([]);
    expect(host.textContent).not.toContain('never change your theme');
  });
  it('the pencil opens a pop-up; the choice applies to the draft and is saved with Save, only for that field', async () => {
    const st = fakeStore(null); await mount(st);
    await press('Edit style');
    expect(q('Choose style')).not.toBeNull();
    await press('Style Calm');
    expect(label('Style')).toBe('Style: Calm');
    expect(st.calls).toEqual([]);
    await press('Edit age group'); await press('Age group 5–7 years'); await press('Edit teaching mode'); await press('Teaching mode Hybrid');
    await press('Save');
    expect(st.calls[0]).toEqual({ teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' });
    expect(st.row()!.prefs).toMatchObject({ teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' });
  });
  it('the selected option is exposed with aria-pressed and a stored value is shown', async () => {
    await mount(fakeStore({ prefs: { teachingMode: 'online', ageGroup: 'mixed' } }));
    expect(label('Teaching mode')).toBe('Teaching mode: Online');
    await press('Edit teaching mode');
    expect(q('Teaching mode Online')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Teaching mode Hybrid')!.getAttribute('aria-pressed')).toBe('false');
  });
  it('presentation only: saving them never changes theme, avatar or subject', async () => {
    const st = fakeStore({ theme_key: 'rose' }); await mount(st);
    await press('Edit style'); await press('Style Playful'); await press('Edit age group'); await press('Age group 13+ years'); await press('Save');
    expect(st.row()!.theme_key).toBe('rose'); expect(st.row()!.avatar).toEqual({});
  });
  it('a failed save shows an error and no summary (error state)', async () => {
    const st = fakeStore(null, { failSave: true }); await mount(st);
    await press('Edit style'); await press('Style Structured'); await press('Save');
    expect(host.querySelector('[role="alert"]')!.textContent).toBe('Could not save. Try again.');
    expect(host.textContent).not.toContain('This is your profile');
  });
  it('unknown stored values read as Not set (never shown, never guessed)', async () => {
    await mount(fakeStore({ prefs: { teachStyle: 'wild', ageGroup: 99 } }));
    expect(label('Style')).toBe('Style: Not set (neutral)');
  });
  it('Hindi: labels and options follow the saved language (machine draft)', async () => {
    const st = fakeStore({ prefs: { teachStyle: 'calm' } }); (st.row() as unknown as { language?: string }).language = 'hi'; await mount(st);
    expect(label('शैली')).toBe('शैली: शांत');
    expect(host.textContent).toContain('आयु वर्ग'); expect(host.textContent).toContain('तय नहीं (तटस्थ)');
    expect(host.textContent).toContain('पढ़ाने का तरीका');
  });
});
