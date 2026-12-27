// @vitest-environment happy-dom
// W2.5 Persona settings "Make it yours" (requirements 1.10 personalisation controls, 2.08 avatar customisation, 2.10 theme
// preview and reset; W2.14 / 1.05 declared coach type). Compared with the V4+ prototype route 'settings'. Behind the
// personalisedSpace flag (default off). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PersonaSettings } from '../../src/space/PersonaSettings';
import { ananya } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Row = { display_name: string; avatar: Record<string, unknown>; theme_key: string | null; coach_type: string | null; prefs: Record<string, unknown> };
const USER = 'coach-ananya';
const base = { profileName: 'Ananya Rao', batches: ananya.batches, role: 'owner' as const };

// In-memory stand-in for the persona store: applies coach_persona_save patches like the candidate SQL does.
function fakeStore(start: Partial<Row> | null, opts: { failRead?: boolean; failSave?: boolean; failFlag?: boolean } = {}) {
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
      if ('languages' in patch && opts.failFlag) return { data: null, error: { message: 'candidate not applied' } };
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
async function mount(store: ReturnType<typeof fakeStore>, extra: { onBack?: () => void; onSaved?: () => void } = {}) {
  await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={base} names={{ roster: [], profileName: 'Ananya Rao' }} {...extra} />); }); await tick();
}

// The clock runs as usual and can be moved on, so nobody waits for the automatic return.
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true }); process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; vi.useRealTimers(); });

describe('PersonaSettings (FB18 lane C: Make it yours)', () => {
  it('renders nothing while the personalisedSpace flag is off (V4 unchanged)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await mount(fakeStore(null));
    expect(host.textContent).toBe('');
  });
  it('turns on per coach from prefs.space when the env flag is unset', async () => {
    delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
    await mount(fakeStore({ prefs: { space: true } }));
    expect(q('Profile header')).not.toBeNull();
  });
  it('layout (FB19 C19/C20/C21): photo, name and role share the header; Coach type, Style, Age group and Teaching mode are label-left, value-right, in that order', async () => {
    await mount(fakeStore(null));
    const prev = q('Avatar preview')!;
    expect(prev.querySelector('svg')).toBeTruthy();
    expect(q('Profile header')!.contains(prev)).toBe(true);
    expect([...host.querySelectorAll('[role="heading"]')].some(h => h.textContent === 'Make it yours')).toBe(false);
    const t = host.textContent!;
    const order = ['Coach type', 'Style', 'Age group', 'Teaching mode'].map(x => t.indexOf(x));
    expect(order.every(i => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(q('Display name: Ananya')).not.toBeNull();
    expect(q('Coach type: Choose')).not.toBeNull();
  });
  it('removes the helper line, per-row source pills and per-row reset controls', async () => {
    await mount(fakeStore({ theme_key: 'rose', display_name: 'Ana', prefs: { coachType: 'home_tutor' } }));
    const t = host.textContent!;
    expect(t).not.toContain('Every personalised value shows where it came from');
    expect(t).not.toContain('Your own page and identity are yours to publish.');
    expect(host.querySelectorAll('[data-testid="provenance"]').length).toBe(0);
    expect([...host.querySelectorAll('[aria-label]')].some(e => /^Reset .* to suggested$/.test(e.getAttribute('aria-label')!) && e.getAttribute('aria-label') !== 'Reset everything to suggested')).toBe(false);
  });
  it('every editable value has a pencil with a label; specialisation is read from the batches and has none', async () => {
    await mount(fakeStore(null));
    for (const l of ['Edit display name', 'Edit subject', 'Edit coach type', 'Edit style', 'Edit age group', 'Edit teaching mode']) expect(q(l), l).not.toBeNull();
    expect(q('Edit specialisation')).toBeNull();
  });
  it('Subject and Coach type open their options inline; choosing applies to the draft and nothing is saved before Save', async () => {
    const store = fakeStore(null);
    await mount(store);
    expect(q('Choose coach type')).toBeNull();
    await press('Edit coach type');
    expect(q('Choose coach type')).not.toBeNull();
    for (const l of ['Independent tutor', 'Home tutor', 'Part-time coach', 'Academy owner', 'Academy coach']) expect(q(`Coach type ${l}`)).not.toBeNull();
    await press('Coach type Home tutor');
    expect(q('Choose coach type')).toBeNull();
    expect(q('Coach type: Home tutor')).not.toBeNull();
    await press('Close choices'); // a pick opens the next field (FB19 C22)
    await press('Edit subject');
    expect(q('Choose subject')).not.toBeNull();
    await press('Close choices');
    expect(q('Choose subject')).toBeNull();
    expect(store.calls).toEqual([]);
  });
  it('the display name is edited in place and an empty or contact-bearing name is refused with nothing saved', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Edit display name');
    await typeInto('Display name', '   ');
    await press('Done editing name');
    expect(host.textContent).toContain('Enter a name of 1 to 40 characters.');
    await typeInto('Display name', 'Call 9876543210');
    await press('Save');
    expect(host.textContent).toContain('Your display name cannot include phone numbers, emails, handles or links.');
    expect(store.calls).toEqual([]);
  });
  it('a child\'s name is refused; the coach\'s own profile name is allowed (QA #477)', async () => {
    const store = fakeStore(null);
    await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={base} names={{ roster: ['Ria Sharma'], profileName: 'Ananya Rao' }} />); }); await tick();
    await press('Edit display name'); await typeInto('Display name', 'Ria'); await press('Save');
    expect(host.textContent).toContain('Do not name children on anything parents or the public see.');
    expect(store.calls).toEqual([]);
    act(() => root.unmount()); root = createRoot(host);
    const own = fakeStore(null);
    await act(async () => { root.render(<PersonaSettings client={own.client} userId={USER} base={base} names={{ roster: ['Ria Sharma'], profileName: 'Ria Kapoor' }} />); }); await tick();
    await press('Edit display name'); await typeInto('Display name', 'Ria Kapoor'); await press('Save');
    expect(own.calls[0]).toEqual({ displayName: 'Ria Kapoor' });
  });
  it('QA #477: the name context is a required prop', () => {
    // @ts-expect-error names is required so the child check cannot be silently off
    expect(<PersonaSettings client={fakeStore(null).client} userId={USER} base={base} />).toBeTruthy();
  });
  it('avatars: ready-made, chosen by specialisation; no build-your-own (no presentation or prop pickers)', async () => {
    await mount(fakeStore(null));
    await press('Upload photo'); await press('Pick an existing avatar');
    const props = [...host.querySelectorAll('[aria-label^="Avatar "]')].map(e => e.getAttribute('aria-label')).filter(l => l !== 'Avatar preview');
    expect(props.length).toBeGreaterThanOrEqual(3);
    expect(host.textContent).not.toContain('Avatar presentation');
    expect(q('Avatar presentation Female')).toBeNull();
    expect(q('Avatar prop brush')).toBeNull();
    expect(q('Avatar brush')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('theme options are minimal (three) and the theme the coach already has stays selectable', async () => {
    await mount(fakeStore(null));
    expect([...host.querySelectorAll('[aria-label^="Theme "]')].length).toBe(3);
    act(() => root.unmount()); root = createRoot(host);
    await mount(fakeStore({ theme_key: 'rose' }));
    expect(q('Theme Rose')!.getAttribute('aria-pressed')).toBe('true');
    expect([...host.querySelectorAll('[aria-label^="Theme "]')].length).toBe(4);
  });
  it('languages: all of them are listed and several can be chosen; the last one cannot be removed', async () => {
    await mount(fakeStore(null));
    const names = [...host.querySelectorAll('[aria-label^="Language "]')].map(e => e.getAttribute('aria-label')!.replace('Language ', ''));
    expect(names).toEqual(expect.arrayContaining(['English', 'Hindi', 'Bengali', 'Marathi', 'Tamil', 'Telugu', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Odia', 'Urdu', 'Assamese']));
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
    await press('Language Tamil'); await press('Language Hindi');
    expect(q('Language Tamil')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
    await press('Language Tamil'); await press('Language Hindi'); await press('Language English');
    expect(host.textContent).toContain('Keep at least one language.');
    expect(q('Language English')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('Save is the last control; nothing is saved until it is tapped; then one patch carries the changes and the profileSaved flag', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Theme Mint'); await press('Upload photo'); await press('Pick an existing avatar'); await press('Avatar palette'); await press('Language Tamil');
    await press('Edit coach type'); await press('Coach type Home tutor');
    expect(store.calls).toEqual([]);
    const buttons = [...host.querySelectorAll('[role="button"]')].map(b => b.getAttribute('aria-label'));
    expect(buttons.indexOf('Save')).toBeGreaterThan(buttons.indexOf('Language Tamil'));
    await press('Save');
    expect(store.calls[0]).toEqual({ themeKey: 'mint', avatar: { style: 'neutral', prop: 'palette' }, declaredCoachType: 'home_tutor' });
    expect(store.calls[1]).toEqual({ profileSaved: true, languages: ['en', 'ta'] });
    expect(store.row()!.prefs).toMatchObject({ profileSaved: true, languages: ['en', 'ta'], coachType: 'home_tutor' });
  });
  it('after Save: a read-only "This is your profile" summary (no controls to edit), then home automatically', async () => {
    const onSaved = vi.fn();
    const store = fakeStore({ display_name: 'Ananya Ma\'am' });
    await mount(store, { onSaved });
    await press('Language Hindi'); await press('Save');
    expect(host.textContent).toContain('This is your profile');
    expect(host.textContent).toContain('Ananya Ma\'am');
    expect(q('Languages: English, Hindi')).not.toBeNull();
    expect(q('Save')).toBeNull(); expect(q('Edit display name')).toBeNull(); expect(q('Edit subject')).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(2700); });
    expect(onSaved).toHaveBeenCalledTimes(1);
  }, 10000);
  it('"Go to home" returns at once; onBack is the fallback; leaving cancels the automatic return', async () => {
    const onBack = vi.fn();
    await mount(fakeStore(null), { onBack });
    await press('Save'); await press('Go to home');
    expect(onBack).toHaveBeenCalledTimes(1);
    act(() => root.unmount()); root = createRoot(host);
    await vi.advanceTimersByTimeAsync(2700);
    expect(onBack).toHaveBeenCalledTimes(1);
  }, 10000);
  it('home content never appears in the edit flow or the summary (fees, attendance, children updated, no-data states, next class)', async () => {
    await mount(fakeStore(null));
    const banned = /fees collected|attendance|children updated|no data|next class|nothing yet/i;
    expect(host.textContent!).not.toMatch(banned);
    await press('Save');
    expect(host.textContent!).not.toMatch(banned);
  });
  it('a no-op Save (nothing changed) still sets profileSaved and shows the summary', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Save');
    expect(store.calls).toEqual([{ profileSaved: true, languages: ['en'] }]);
    expect(host.textContent).toContain('This is your profile');
  });
  it('failed core save: error shown, stays on the edit screen, the flag is not set and nothing is lost', async () => {
    const store = fakeStore(null, { failSave: true });
    await mount(store);
    await press('Theme Mint'); await press('Save');
    expect(host.textContent).toContain('Could not save. Try again.');
    expect(host.textContent).not.toContain('This is your profile');
    expect(store.calls).toEqual([{ themeKey: 'mint' }]);
    expect(q('Theme Mint')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('flag/language store not available yet (candidate not applied): the other values are kept and the summary still shows', async () => {
    const store = fakeStore(null, { failFlag: true });
    await mount(store);
    await press('Theme Mint'); await press('Save');
    expect(store.row()!.theme_key).toBe('mint');
    expect(host.textContent).toContain('This is your profile');
    expect(store.row()!.prefs).not.toHaveProperty('profileSaved');
  });
  it('2.10: "Return to original V4 look" is stored, hides the avatar choices, and can be undone', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Return to original V4 look');
    expect(store.calls).toEqual([{ originalLook: true }]);
    expect(q('Avatar preview')).toBeNull(); expect(q('Avatar brush')).toBeNull();
    await press('Use my personalized look');
    expect(store.calls[1]).toEqual({ originalLook: null });
    expect(q('Avatar preview')).not.toBeNull();
  });
  it('"Reset to suggested" (all) clears every stored look value and the declared coach type', async () => {
    const store = fakeStore({ theme_key: 'rose', display_name: 'Ana', avatar: { style: 'male', prop: 'brush' }, prefs: { coachType: 'home_tutor', space: true } });
    await mount(store);
    await press('Reset everything to suggested');
    expect(store.calls).toEqual([{ displayName: null, avatar: null, themeKey: null, coachType: null, primary: null, declaredCoachType: null, originalLook: null }]);
    expect(store.row()!.prefs).toEqual({ space: true });
  });
  it('a failed load shows a calm error with retry, never a half-personalised screen', async () => {
    await mount(fakeStore(null, { failRead: true }));
    expect(host.textContent).toContain('Could not load your look.');
    expect(q('Try loading again')).not.toBeNull();
    expect(q('Save')).toBeNull();
  });
  it('shows a loading state while the look is read, then the screen', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>(r => { release = r; });
    const store = fakeStore(null);
    const slow = { ...store.client, from: (t: string) => { const b = store.client.from() as Record<string, unknown>; const then = b.then as (r: (x: unknown) => unknown) => Promise<unknown>; b.then = (res: (x: unknown) => unknown) => gate.then(() => then(res)); void t; return b; } };
    await act(async () => { root.render(<PersonaSettings client={slow} userId={USER} base={base} names={{ roster: [], profileName: 'Ananya Rao' }} />); }); await tick();
    expect(host.textContent).toContain('Loading your look…');
    release(); await tick(); await tick();
    expect(host.textContent).not.toContain('Loading your look…');
    expect(q('Profile header')).not.toBeNull();
  });
  it('accessibility: every control is a labelled button of at least 44 px; choices expose aria-pressed', async () => {
    await mount(fakeStore({ theme_key: 'rose' }));
    const buttons = [...host.querySelectorAll('[role="button"]')] as HTMLElement[];
    expect(buttons.length).toBeGreaterThan(10);
    for (const b of buttons) { expect(b.getAttribute('aria-label')).toBeTruthy(); const cs = getComputedStyle(b); expect(Math.max(parseInt(cs.minHeight || '0', 10) || 0, parseInt(cs.height || '0', 10) || 0), b.getAttribute('aria-label')!).toBeGreaterThanOrEqual(44); }
    expect(q('Theme Rose')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Theme Peach')!.getAttribute('aria-pressed')).toBe('false');
    expect(q('Save')!.hasAttribute('aria-pressed')).toBe(false);
  });
});
