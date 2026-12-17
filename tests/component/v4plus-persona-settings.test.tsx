// @vitest-environment happy-dom
// W2.5 Persona settings "Make it yours" (requirements 1.10 personalisation controls, 2.08 avatar customisation, 2.10 theme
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

describe('PersonaSettings (W2.5)', () => {
  it('renders nothing while the personalisedSpace flag is off (V4 unchanged)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await mount(fakeStore(null));
    expect(host.textContent).toBe('');
  });
  it('turns on per coach from prefs.space when the env flag is unset', async () => {
    delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
    await mount(fakeStore({ prefs: { space: true } }));
    expect(host.textContent).toContain('Make it yours');
  });
  it('1.10: lists each value with where it came from, in prototype order', async () => {
    await mount(fakeStore(null));
    const t = host.textContent!;
    expect(t).toContain('Make it yours');
    expect(t).toContain('Every personalised value shows where it came from and can be changed or reset.');
    const order = ['Display name', 'Subject', 'Coach type', 'Avatar', 'Theme', 'Language'].map(x => t.indexOf(x));
    expect(order.every(i => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(q('Display name: Ananya, Suggested')).not.toBeNull();
    expect(q('Theme: Peach, Suggested')).not.toBeNull();
    expect(q('Coach type: Not added, Not added')).not.toBeNull();
    expect(q('Reset theme to suggested')).toBeNull();
  });
  it('2.10: a theme preview changes only what is shown until "Save my look"; Cancel restores', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Theme Rose');
    expect(host.textContent).toContain('Preview: Rose. Not saved yet.');
    expect(store.calls).toEqual([]);
    await press('Cancel preview');
    expect(host.textContent).not.toContain('Preview:');
    await press('Theme Rose');
    await press('Save my look');
    expect(store.calls).toEqual([{ themeKey: 'rose' }]);
    expect(q('Theme: Rose, Your choice')).not.toBeNull();
  });
  it('2.08: avatar presentation and prop are the coach\'s choice, previewed then saved; never change the theme', async () => {
    const store = fakeStore(null);
    await mount(store);
    expect(host.textContent).toContain('Avatar presentation (your choice; never inferred)');
    await press('Avatar presentation Female');
    await press('Avatar prop palette');
    expect(store.calls).toEqual([]);
    await press('Save my look');
    expect(store.calls).toEqual([{ avatar: { style: 'female', prop: 'palette' } }]);
    expect(q('Theme: Peach, Suggested')).not.toBeNull();
  });
  it('1.10: per-field "Reset to suggested" appears only for a changed value and restores the derived one', async () => {
    const store = fakeStore({ theme_key: 'rose', display_name: 'Ananya Ma\'am' });
    await mount(store);
    expect(q('Reset theme to suggested')).not.toBeNull();
    expect(q('Reset subject to suggested')).toBeNull();
    await press('Reset theme to suggested');
    expect(store.calls).toEqual([{ themeKey: null }]);
    expect(q('Theme: Peach, Suggested')).not.toBeNull();
    expect(q('Display name: Ananya Ma\'am, Your choice')).not.toBeNull();
  });
  it('"Reset to suggested" (all) clears every stored look value and the declared coach type', async () => {
    const store = fakeStore({ theme_key: 'rose', display_name: 'Ana', avatar: { style: 'male', prop: 'brush' }, prefs: { coachType: 'home_tutor', space: true } });
    await mount(store);
    await press('Reset everything to suggested');
    expect(store.calls).toEqual([{ displayName: null, avatar: null, themeKey: null, coachType: null, primary: null, declaredCoachType: null, originalLook: null }]);
    expect(store.row()!.prefs).toEqual({ space: true });
  });
  it('W2.14: the coach declares one of the five coach types; the prototype note explains it', async () => {
    const store = fakeStore(null);
    await mount(store);
    for (const l of ['Independent tutor', 'Home tutor', 'Part-time coach', 'Academy owner', 'Academy coach']) expect(q(`Coach type ${l}`)).not.toBeNull();
    await press('Coach type Home tutor');
    expect(store.calls).toEqual([{ declaredCoachType: 'home_tutor' }]);
    expect(host.textContent).toContain('You travel to learners: we add travel time between homes.');
    expect(q('Coach type: Home tutor, Your choice')).not.toBeNull();
  });
  it('1.10: the display name can be changed; an empty name is refused with a message and nothing saved', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Change display name');
    await typeInto('Display name', '   ');
    await press('Save display name');
    expect(host.textContent).toContain('Enter a name of 1 to 40 characters.');
    expect(store.calls).toEqual([]);
    await typeInto('Display name', 'Ananya Ma\'am');
    await press('Save display name');
    expect(store.calls).toEqual([{ displayName: 'Ananya Ma\'am' }]);
  });
  it('a display name with contact details or a child\'s name is refused with the shared message; nothing saved', async () => {
    const store = fakeStore(null);
    await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={base} names={{ roster: ['Ria Sharma'], profileName: 'Ananya Rao' }} />); }); await tick();
    await press('Change display name');
    await typeInto('Display name', 'Call 9876543210');
    await press('Save display name');
    expect(host.textContent).toContain('Your display name cannot include phone numbers, emails, handles or links.');
    expect(host.textContent).not.toContain('Express interest');
    await typeInto('Display name', 'Ria');
    await press('Save display name');
    expect(host.textContent).toContain('Do not name children on anything parents or the public see.');
    expect(store.calls).toEqual([]);
  });
  it('QA #477 HIGH (D-V4P-L3-09): the coach saves their own (provider profile) name even when a learner shares a first name; the exemption source is names.profileName, not the shown display name', async () => {
    const store = fakeStore(null);
    await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={base} names={{ roster: ['Ria Sharma'], profileName: 'Ria Kapoor' }} />); }); await tick();
    await press('Change display name');
    await typeInto('Display name', 'Ria Kapoor');
    await press('Save display name');
    expect(store.calls).toEqual([{ displayName: 'Ria Kapoor' }]);
  });
  it('QA #477 MEDIUM: the name context is a required prop', () => {
    // @ts-expect-error names is required so the child check cannot be silently off
    expect(<PersonaSettings client={fakeStore(null).client} userId={USER} base={base} />).toBeTruthy();
  });
  it('2.10: "Return to original V4 look" is stored and can be undone', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Return to original V4 look');
    expect(store.calls).toEqual([{ originalLook: true }]);
    await press('Use my personalised look');
    expect(store.calls[1]).toEqual({ originalLook: null });
  });
  it('a failed save shows an error and keeps the preview so nothing is lost', async () => {
    const store = fakeStore(null, { failSave: true });
    await mount(store);
    await press('Theme Mint');
    await press('Save my look');
    expect(host.textContent).toContain('Could not save. Try again.');
    expect(host.textContent).toContain('Preview: Mint. Not saved yet.');
  });
  it('a failed load shows a calm error with retry, never a half-personalised screen', async () => {
    await mount(fakeStore(null, { failRead: true }));
    expect(host.textContent).toContain('Could not load your look.');
    expect(q('Try loading again')).not.toBeNull();
    expect(host.textContent).not.toContain('Theme');
  });
  it('accessibility: chip selection is exposed to assistive tech with aria-pressed (QA #447 FIX 2)', async () => {
    const store = fakeStore({ theme_key: 'rose', prefs: { coachType: 'home_tutor' } });
    await mount(store);
    expect(q('Theme Rose')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Theme Peach')!.getAttribute('aria-pressed')).toBe('false');
    expect(q('Coach type Home tutor')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Coach type Academy coach')!.getAttribute('aria-pressed')).toBe('false');
    expect(q('Avatar presentation Neutral')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Avatar prop brush')!.getAttribute('aria-pressed')).toBe('true');
    await press('Avatar presentation Female');
    expect(q('Avatar presentation Female')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Avatar presentation Neutral')!.getAttribute('aria-pressed')).toBe('false');
    expect(q('Save my look')!.hasAttribute('aria-pressed')).toBe(false);
  });
  it('shows a loading state while the look is read (QA #447 LOW), then the screen', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>(r => { release = r; });
    const store = fakeStore(null);
    const slow = { ...store.client, from: (t: string) => { const b = store.client.from() as Record<string, unknown>; const then = b.then as (r: (x: unknown) => unknown) => Promise<unknown>; b.then = (res: (x: unknown) => unknown) => gate.then(() => then(res)); void t; return b; } };
    await act(async () => { root.render(<PersonaSettings client={slow} userId={USER} base={base} names={{ roster: [], profileName: 'Ananya Rao' }} />); }); await tick();
    expect(host.textContent).toContain('Loading your look…');
    expect(host.textContent).not.toContain('Make it yours');
    release(); await tick(); await tick();
    expect(host.textContent).not.toContain('Loading your look…');
    expect(host.textContent).toContain('Make it yours');
  });
  it('loading state stays hidden when the flag is off by env (V4 unchanged)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const store = fakeStore(null);
    const never = { ...store.client, from: () => { const b = store.client.from() as Record<string, unknown>; b.then = () => new Promise(() => {}); return b; } };
    await act(async () => { root.render(<PersonaSettings client={never} userId={USER} base={base} names={{ roster: [], profileName: 'Ananya Rao' }} />); }); await tick();
    expect(host.textContent).toBe('');
  });
  it('accessibility: every control is a labelled button of at least 44 px', async () => {
    await mount(fakeStore(null));
    const buttons = [...host.querySelectorAll('[role="button"]')] as HTMLElement[];
    expect(buttons.length).toBeGreaterThan(10);
    for (const b of buttons) { expect(b.getAttribute('aria-label')).toBeTruthy(); expect(parseInt(getComputedStyle(b).minHeight || '0', 10)).toBeGreaterThanOrEqual(44); }
  });
});
