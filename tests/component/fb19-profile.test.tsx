// @vitest-environment happy-dom
// FB19 profile lane (C17 to C23, C26): back arrow at the top, name and role beside the photo, flat fields, inline options with
// auto-advance, three bottom buttons, a tappable photo with Camera / Gallery / Existing avatar, and a profile page that holds
// only profile personalisation. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { PersonaSettings, type AvatarPhotoStore, type AvatarPhotoPicker } from '../../src/space/PersonaSettings';
import { loadPersonalInput, PersonalSpaceTop } from '../../src/today/TodayTop';
import { ananya, NOW } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Row = { display_name: string; avatar: Record<string, unknown>; theme_key: string | null; coach_type: string | null; prefs: Record<string, unknown> };
const USER = 'coach-ananya';
const base = { profileName: 'Ananya Rao', batches: ananya.batches, role: 'owner' as const };
function fakeStore(start: Partial<Row> | null) {
  let row: Row | null = start ? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {}, ...start } : null;
  const calls: Record<string, unknown>[] = [];
  const client = {
    from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b; b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: row, error: null }).then(res); return b; },
    rpc: async (_n: string, args?: Record<string, unknown>) => {
      const patch = args!.patch as Record<string, unknown>; calls.push(patch);
      const r: Row = row ?? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {} }; const prefs = { ...r.prefs };
      for (const [k, v] of Object.entries(patch)) {
        if (k === 'displayName') r.display_name = (v as string) ?? ''; else if (k === 'avatar') r.avatar = (v as Record<string, unknown>) ?? {}; else if (k === 'themeKey') r.theme_key = v as string | null;
        else { const key = k === 'declaredCoachType' ? 'coachType' : k; if (v === null) delete prefs[key]; else prefs[key] = v; }
      }
      row = { ...r, prefs }; return { data: null, error: null };
    },
  };
  return { client, calls };
}
// A real, tiny PNG (1x1) so the photo rules accept it.
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), ch => ch.charCodeAt(0));
const memPhoto = (start: string | null = null) => { const st = { value: start, sets: 0, clears: 0 }; const store: AvatarPhotoStore = { get: async () => st.value, set: async v => { st.value = v; st.sets++; }, clear: async () => { st.value = null; st.clears++; } }; return { st, store }; };

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
type Extra = { photoStore?: AvatarPhotoStore; photoPicker?: AvatarPhotoPicker; onBack?: () => void };
async function mount(store: ReturnType<typeof fakeStore>, extra: Extra = {}) {
  await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={base} names={{ roster: [], profileName: 'Ananya Rao' }} {...extra} />); }); await tick();
}
beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('FB19 C19/C21: header with name and role beside the photo', () => {
  it('no "Make it yours" title; the name and the "<Subject> Coach" line sit in the same header as the photo, each with an edit control', async () => {
    await mount(fakeStore({ display_name: 'Ananya' }));
    expect([...host.querySelectorAll('[role="heading"]')].some(h => h.textContent === 'Make it yours')).toBe(false);
    const photo = q('Avatar preview')!; const name = q('Display name: Ananya')!; const role = q('Role: Drawing Coach')!;
    expect(photo && name && role).toBeTruthy();
    const head = q('Profile header')!;
    expect(head.contains(photo) && head.contains(name) && head.contains(role)).toBe(true);
    expect(q('Edit display name')).not.toBeNull(); expect(q('Edit subject')).not.toBeNull();
    // the name and subject rows are gone from the field list
    expect(host.querySelectorAll('[aria-label="Display name: Ananya"]').length).toBe(1);
  });
  it('the role line for general coaching is just "Coach"', async () => {
    const store = fakeStore(null);
    await act(async () => { root.render(<PersonaSettings client={store.client} userId={USER} base={{ ...base, batches: [] }} names={{ roster: [], profileName: 'Ananya Rao' }} />); }); await tick();
    expect(q('Role: Coach')).not.toBeNull();
  });
});

describe('FB19 C20: the fields block is flat', () => {
  it('has no card colour and no border', async () => {
    await mount(fakeStore(null));
    const block = q('Profile fields')!;
    expect(block).not.toBeNull();
    const cs = getComputedStyle(block);
    expect(cs.borderTopWidth === '' || cs.borderTopWidth === '0px').toBe(true);
    expect(cs.backgroundColor === '' || /^rgba\(0, 0, 0, 0(\.0+)?\)$/.test(cs.backgroundColor) || cs.backgroundColor === 'transparent').toBe(true);
  });
});

describe('FB19 C22: options inline, pick moves to the next field', () => {
  it('empty values say "Choose"; Edit opens the options right under that row; a pick opens the next field; the last pick closes', async () => {
    const store = fakeStore(null);
    await mount(store);
    expect(q('Coach type: Choose')).not.toBeNull(); expect(host.textContent).not.toContain('Not set (neutral)');
    await press('Edit coach type');
    const row = q('Coach type: Choose')!.closest('[data-testid="row-type"]')!;
    expect(row.nextElementSibling!.getAttribute('aria-label')).toBe('Choose coach type');
    await press('Coach type Home tutor');
    expect(q('Coach type: Home tutor')).not.toBeNull();
    expect(q('Choose style')).not.toBeNull();            // advanced to the next field
    const optionOf = (prefix: string) => (host.querySelector(`[aria-label="Choose ${prefix}"] [role="button"]`) as HTMLElement).getAttribute('aria-label')!;
    await press(optionOf('style')); expect(q('Choose age group')).not.toBeNull();
    await press(optionOf('age group')); expect(q('Choose teaching mode')).not.toBeNull();
    await press(optionOf('teaching mode'));
    expect(host.querySelector('[role="radiogroup"]')).toBeNull(); // last field: nothing more to open
    expect(store.calls).toEqual([]);                      // still a draft until Save
  });
  it('subject is picked from the header and moves on to Coach type', async () => {
    await mount(fakeStore(null));
    await press('Edit subject'); expect(q('Choose subject')).not.toBeNull();
    await press('Close choices'); expect(q('Choose subject')).toBeNull();
    await press('Edit subject');
    const first = host.querySelector('[aria-label="Choose subject"] [role="button"]') as HTMLElement;
    await act(async () => { first.click(); }); await tick();
    expect(q('Choose subject')).toBeNull(); expect(q('Choose coach type')).not.toBeNull();
  });
});

describe('FB19 C23: three separate buttons and a helper line', () => {
  it('Save changes, Reset and Original look sit together at the bottom, with one line saying what Save keeps', async () => {
    await mount(fakeStore(null));
    expect(host.textContent).toContain('Save keeps every change on this page');
    const bar = q('Save')!.parentElement!;
    expect(bar.contains(q('Reset everything to suggested')!) && bar.contains(q('Return to original V4 look')!)).toBe(true);
    expect(q('Save')!.textContent).toBe('Save changes'); expect(q('Reset everything to suggested')!.textContent).toBe('Reset'); expect(q('Return to original V4 look')!.textContent).toBe('Original look');
    const labels = [...host.querySelectorAll('[role="button"]')].map(b => b.getAttribute('aria-label'));
    expect(labels.indexOf('Save')).toBeGreaterThan(labels.indexOf('Language English'));
  });
});

describe('FB19 C18: photo with Camera, Gallery and Existing avatar', () => {
  it('the photo and an Upload button right under it open a pop-up with three options', async () => {
    await mount(fakeStore(null));
    const photo = q('Avatar preview')!; const up = q('Upload photo')!;
    expect(up).not.toBeNull();
    expect(photo.parentElement).toBe(up.parentElement);
    expect(q('Choose picture source')).toBeNull();
    await press('Avatar preview');
    for (const l of ['Capture with camera', 'Choose from gallery', 'Pick an existing avatar']) expect(q(l), l).not.toBeNull();
    await press('Close picture options'); expect(q('Choose picture source')).toBeNull();
    await press('Upload photo'); expect(q('Choose picture source')).not.toBeNull();
  });
  it('existing avatar: shows the built-in set, then returns to the same page with the new avatar chosen', async () => {
    const store = fakeStore(null);
    await mount(store);
    await press('Upload photo'); await press('Pick an existing avatar');
    await press('Avatar palette');
    expect(q('Choose picture source')).toBeNull(); expect(q('Avatar existing choices')).toBeNull();
    expect(q('Profile header')).not.toBeNull();
    await press('Save');
    expect(store.calls[0]).toEqual({ avatar: { style: 'neutral', prop: 'palette' } });
  });
  it('gallery and camera: the chosen photo shows in the preview on the same page; Save stores it; cancel keeps the old picture', async () => {
    const { st, store: photoStore } = memPhoto();
    const picks: (Uint8Array | null)[] = [PNG, null];
    const photoPicker: AvatarPhotoPicker = { camera: vi.fn(async () => picks.shift() ?? null), gallery: vi.fn(async () => picks.shift() ?? null) };
    const store = fakeStore(null);
    await mount(store, { photoStore, photoPicker });
    await press('Avatar preview'); await press('Choose from gallery');
    expect(photoPicker.gallery).toHaveBeenCalled();
    expect(q('Choose picture source')).toBeNull();
    expect(q('Avatar preview')!.querySelector('img')).not.toBeNull();
    expect(st.sets).toBe(0);                        // draft until Save
    await press('Upload photo'); await press('Capture with camera'); // cancelled: nothing changes
    expect(photoPicker.camera).toHaveBeenCalled();
    expect(q('Avatar preview')!.querySelector('img')).not.toBeNull();
    await press('Save');
    expect(st.sets).toBe(1); expect(st.value).toMatch(/^data:image\/png;base64,/);
  });
  it('a file that is not a photo shows a calm error and leaves the old picture; a saved photo loads back', async () => {
    const { store: photoStore } = memPhoto('data:image/png;base64,AAAA');
    const photoPicker: AvatarPhotoPicker = { camera: async () => null, gallery: async () => Uint8Array.from([1, 2, 3]) };
    await mount(fakeStore(null), { photoStore, photoPicker });
    expect(q('Avatar preview')!.querySelector('img')).not.toBeNull();
    await press('Avatar preview'); await press('Choose from gallery');
    expect(host.textContent).toContain('That file is not a photo we can use');
    expect(q('Avatar preview')!.querySelector('img')!.getAttribute('src')).toBe('data:image/png;base64,AAAA');
  });
  it('picking an existing avatar after a photo removes the photo on Save', async () => {
    const { st, store: photoStore } = memPhoto('data:image/png;base64,AAAA');
    await mount(fakeStore(null), { photoStore });
    await press('Upload photo'); await press('Pick an existing avatar'); await press('Avatar palette'); await press('Save');
    expect(st.clears).toBe(1); expect(st.value).toBeNull();
  });
});

describe('FB19 C17: back arrow at the very top', () => {
  it('the back arrow shares the header row (top of the page) and calls onBack', async () => {
    const onBack = vi.fn();
    await mount(fakeStore(null), { onBack });
    const back = q('Back')!; const head = q('Profile header')!;
    expect(head.firstElementChild).toBe(back); // the arrow is the first thing on the page, in the same row as the photo and name
    expect(head.contains(q('Avatar preview')!)).toBe(true);
    await press('Back'); expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('FB19 C26: the profile page holds only profile personalisation', () => {
  const academy = { id: 'academy-fictional', timezone: 'Asia/Kolkata', role: 'owner' as const };
  const load = () => loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 },
    { roster: async () => ({ batches: ananya.batches, students: [{ archived_at: null }] }), sessions: async () => ananya.sessions });
  it('PersonalSpaceTop tells the host while the editor is open, and clears it on Back', async () => {
    const seen: boolean[] = [];
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} onEditingChange={e => seen.push(e)}
      settings={onBack => <button aria-label="settings-back" onClick={onBack}>settings</button>} />); });
    for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); });
    expect(seen.at(-1)).toBeFalsy();
    await act(async () => { (q('Edit your profile') as HTMLElement).click(); }); await tick();
    expect(host.textContent).toContain('settings'); expect(seen.at(-1)).toBe(true);
    await act(async () => { q('settings-back')!.click(); }); await tick();
    expect(seen.at(-1)).toBe(false);
  });
});
