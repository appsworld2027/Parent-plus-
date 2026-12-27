// @vitest-environment happy-dom
// V6 shell: a lane's screen appears as soon as it is exported, everything else keeps the earlier screen, and the flag switches all of it off.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
// The founders' published wording as the database would return it; null: nothing published, 'down': the request fails.
const wording = vi.hoisted(() => ({ now: null as null | 'down' | { version: number; copy: Record<string, string> }, kept: null as string | null }));
vi.mock('../../src/auth/client', () => { const answer = async () => { if (wording.now === 'down') throw new Error('offline'); return { data: wording.now, error: null }; }; const q: any = { select: () => q, order: () => q, limit: () => q, eq: () => q, maybeSingle: answer }; return { supabase: { from: () => q } }; });
const who = vi.hoisted(() => ({ user: 'u1' as string | null, academy: { id: 'a1', role: 'owner' } as null | { id: string; role: string } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: who.user ? { user: { id: who.user } } : null, academy: who.academy }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' })); // the lanes the shell opens include Fees
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => wording.kept, setItem: async (_k: string, v: string) => { wording.kept = v; }, removeItem: async () => {} } }));
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { LookPreview } from '../../src/ui/v6/look';
import { useLook, useShell, useUnsaved } from '../../src/v6/shell';
import { looks } from '../../src/v6/look/saved';
import { lanes, more as MORE } from '../../src/v6/shell/registry';
import { LANES, ROUTES, ROUTE_NAMES } from '../../src/v6/shell/routes';
import { V6Look } from '../../src/v6/shell/V6Look';
import { START_LIMIT_MS, V6Shell, type EarlierBridge } from '../../src/v6/shell/V6Shell';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root, bridge: EarlierBridge | null | undefined;
const Earlier = ({ v6 }: { v6: EarlierBridge | null }) => { bridge = v6; const [s] = React.useState(v6?.screen ?? 'Today'); return <div>EARLIER {s}</div>; };
const Classes = () => { const s = useShell(), [dirty, set] = React.useState(false); useUnsaved(dirty); return <div>V6 CLASSES<button aria-label="type" onClick={() => set(true)} /><button aria-label="class" onClick={() => s.go('class', { id: 'c1' })} /><button aria-label="today" onClick={() => s.tab('today')} /><button aria-label="support" onClick={() => s.earlier('Support')} /></div>; };
const Class = ({ params }: { params: Record<string, string> }) => { const s = useShell(); return <div>V6 CLASS {params.id}<button aria-label="back" onClick={s.back} /></div>; };
/** What the coach's account answers about their look. */
const account = (store: Partial<typeof looks.store>) => { Object.assign(looks.store, store); };
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { await act(async () => { root.render(<FeedbackProvider><V6Look><V6Shell earlier={v6 => <Earlier v6={v6} />} /></V6Look></FeedbackProvider>); }); await flush(); };
const click = async (l: string) => { await act(async () => { (document.querySelector(`[aria-label="${l}"]`) as HTMLElement).click(); }); await flush(); };
const press = async (text: string) => { await act(async () => { ([...document.querySelectorAll('[role=button]')].find(b => b.textContent === text) as HTMLElement).click(); }); await flush(); };
const shown = () => host.textContent ?? '';
beforeEach(() => { wording.now = null; wording.kept = null; process.env.EXPO_PUBLIC_COACH_V6 = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  account({ load: () => new Promise(() => {}), save: async () => undefined });
  for (const l of LANES) lanes[l] = { screens: {} }; // each test says what is ready, so shipping a real screen never changes these tests
  lanes.classes = { screens: { classes: Classes, class: Class } }; });
afterEach(() => { act(() => root.unmount()); host.remove(); lanes.classes = { screens: {} }; who.user = 'u1'; lanes.invited = { screens: {} }; lanes.week = { screens: {} }; lanes.look = { screens: {} }; });

it('shows the earlier screen until V6 has one, then V6 opens from the earlier app too', async () => {
  await mount(); expect(shown()).toContain('EARLIER Today');
  expect(bridge!.take('Students')).toBe(false); expect(shown()).toContain('EARLIER Today');
  await act(async () => { expect(bridge!.take('Schedule')).toBe(true); }); expect(shown()).toContain('V6 CLASSES'); expect(shown()).not.toContain('EARLIER');
  await click('class'); expect(shown()).toContain('V6 CLASS c1'); await click('back'); expect(shown()).toContain('V6 CLASSES');
  await click('support'); expect(shown()).toContain('EARLIER Support'); expect(bridge!.opened).toBe(true);
  await act(async () => { expect(bridge!.back()).toBe(true); }); expect(shown()).toContain('V6 CLASSES');
  await click('today'); expect(shown()).toContain('EARLIER Today'); expect(bridge!.back()).toBe(false);
});
it('an earlier screen that has been drawn in the V6 look opens in the shell, asks about unsaved work, and Back returns', async () => {
  const kept = MORE.Support;
  MORE.Support = () => { const s = useShell(), [dirty, set] = React.useState(false); useUnsaved(dirty); return <div>V6 MORE<button aria-label="type" onClick={() => set(true)} /><button aria-label="back" onClick={s.back} /></div>; };
  try {
    await mount(); await act(async () => { bridge!.take('Schedule'); }); await click('support');
    expect(shown()).toContain('V6 MORE'); expect(shown()).not.toContain('EARLIER'); expect(host.querySelector('[data-testid="v6-more-support"]')).toBeTruthy();
    await click('type'); await click('back'); expect(document.body.textContent).toContain('Leave without saving?');
    await press('Leave'); expect(shown()).toContain('V6 CLASSES');
  } finally { if (kept) MORE.Support = kept; else delete MORE.Support; }
});
it('every route opens something: its V6 screen, or the earlier screen that stands in for it, and Back leads home', async () => {
  for (const route of ROUTE_NAMES.filter(r => ROUTES[r].lane !== 'setup' && r !== 'classes')) {
    lanes.classes = { screens: { classes: () => { const s = useShell(); return <div>V6 CLASSES<button aria-label="next" onClick={() => s.go(route)} /></div>; } } };
    act(() => root.unmount()); root = createRoot(host); await mount(); await act(async () => { bridge!.take('Schedule'); }); await click('next');
    expect(shown(), route).toBe(`EARLIER ${ROUTES[route].earlier}`); await act(async () => { expect(bridge!.back(), route).toBe(true); }); expect(shown(), route).toBe('V6 CLASSES');
  }
});
it('unsaved work asks before it is lost', async () => {
  await mount(); await act(async () => { bridge!.take('Schedule'); });
  await click('type'); await click('class'); expect(shown()).toContain('V6 CLASSES'); expect(document.body.textContent).toContain('Leave without saving?');
  await press('Keep editing'); expect(shown()).toContain('V6 CLASSES');
  await click('class'); await press('Leave'); expect(shown()).toContain('V6 CLASS c1');
});
it('a save that finishes while the question is open closes it: there is nothing left to lose', async () => {
  const Saving = () => { const s = useShell(); useUnsaved(true); return <div>V6 SAVING<button aria-label="back" onClick={s.back} /><button aria-label="saved" onClick={() => { s.hold(false); s.back(); }} /></div>; };
  lanes.classes = { screens: { classes: Classes, class: Saving } }; await mount(); await act(async () => { bridge!.take('Schedule'); }); await click('class'); expect(shown()).toContain('V6 SAVING');
  await click('back'); expect(document.body.textContent).toContain('Leave without saving?'); await click('saved'); expect(shown()).toContain('V6 CLASSES'); 
  await act(async () => { document.querySelectorAll('*').forEach(e => e.dispatchEvent(new Event('animationend', { bubbles: true }))); }); // the sheet is gone once it has faded
  expect(document.body.textContent).not.toContain('Leave without saving?');
});
it('an unfinished step opens first, and a lane that fails to answer never blocks the app', async () => {
  lanes.invited = { screens: {}, start: async () => { throw new Error('offline'); } };
  lanes.week = { screens: { b_review: () => <div>V6 REVIEW</div> }, start: async who => who.userId === 'u1' ? 'b_review' : null };
  await mount(); expect(shown()).toContain('V6 REVIEW'); lanes.invited = { screens: {} };
});
it('screens read the coach’s saved look, a change shows at once and is saved, and a failed read keeps the standard look', async () => {
  const save = vi.fn(async () => undefined);
  const Shown = () => { const l = useLook(); return <div>{l.c.main} {l.c.accent} {l.chosen.avatar} {l.coach.subjectName}<button aria-label="theme" onClick={() => l.change({ theme: 'football.floodlight' })} /></div>; };
  lanes.classes = { screens: { classes: Shown } };
  account({ load: async () => ({ coach: { name: 'Rahul', subjects: ['cricket', 'drawing'], gender: 'M' }, saved: { palette: 'football.green' } }), save });
  await mount(); await act(async () => { bridge!.take('Schedule'); }); expect(shown()).toContain('#2fd27a #a3f0c4 m1 Cricket');
  await click('theme'); expect(shown()).toContain('#3abeff #b6f04a'); expect(save).toHaveBeenCalledWith('u1', { theme: 'football.floodlight', palette: null });
  act(() => root.unmount()); root = createRoot(host); account({ load: async () => { throw new Error('offline'); }, save });
  await mount(); await act(async () => { bridge!.take('Schedule'); }); expect(shown()).toContain('#3abeff #8fe3c4 n1');
});
it('published wording reaches the screen, stays when the network is gone, and a failure shows the shipped words (V6-R-42, 45, 48)', async () => {
  lanes.classes = { screens: { classes: () => <div>{useLook().t('common.your-week')}</div> } };
  const open = async () => { act(() => root.unmount()); root = createRoot(host); await mount(); await act(async () => { bridge!.take('Schedule'); }); };
  wording.now = 'down'; await open(); expect(shown()).toBe('Your week');
  wording.now = { version: 3, copy: { 'app|common.your-week': 'This week’s classes' } }; await open(); expect(shown()).toBe('This week’s classes');
  wording.now = 'down'; await open(); expect(shown()).toBe('This week’s classes');
  wording.now = { version: 4, copy: { 'app|common.your-week': 'Your week' } }; await open(); expect(shown()).toBe('Your week');
});
it('a new coach signs in before the profile exists: the look is read again when setup is finished', async () => {
  let ready = false; const load = vi.fn(async () => ({ coach: ready ? { name: 'Rahul', subjects: ['football'], gender: 'M' } : { name: '', subjects: [], gender: '' }, saved: {} }));
  account({ load, save: async () => undefined }); lanes.classes = { screens: { classes: () => { const l = useLook(); return <div>{l.coach.name} {l.c.accent} {l.chosen.avatar}</div>; } } };
  who.academy = null; await mount(); await act(async () => { bridge!.take('Schedule'); }); expect(shown()).toBe(' #8fe3c4 n1');
  ready = true; who.academy = { id: 'a1', role: 'owner' }; await mount(); expect(shown()).toBe('Rahul #b6f04a m1');
});
it('a choice made while the saved look is still loading stays, over what then arrives', async () => {
  let arrive!: () => void; const late = new Promise<void>(r => { arrive = r; }), save = vi.fn(async () => undefined);
  account({ load: async () => { await late; return { coach: { name: 'Rahul', subjects: ['football'], gender: 'M' }, saved: { tone: 'friendly', textSize: 'L', palette: 'football.green' } }; }, save });
  lanes.classes = { screens: { classes: () => { const l = useLook(); return <div>{l.coach.name} {l.chosen.tone} {l.chosen.textSize} {l.chosen.palette}<button aria-label="pro" onClick={() => l.change({ tone: 'professional' })} /></div>; } } };
  await mount(); await act(async () => { bridge!.take('Schedule'); }); await click('pro'); expect(shown()).toBe(' professional M drawing.mint'); expect(save).toHaveBeenCalledWith('u1', { tone: 'professional' });
  arrive(); await flush(); expect(shown()).toBe('Rahul professional M football.green');
});
it('nobody signed in: the app opens, even when a lane asks for a first screen', async () => {
  who.user = null; lanes.week = { screens: {}, start: async () => 'b_review' }; await mount(); expect(shown()).toContain('EARLIER Today');
});
it('a lane that never answers cannot keep the app closed, and its late answer changes nothing', async () => {
  vi.useFakeTimers(); try {
    let answer!: (r: 'b_review') => void; lanes.invited = { screens: {}, start: () => new Promise(r => { answer = r as never; }) }; lanes.week = { screens: { b_review: () => <div>V6 REVIEW</div> } };
    await act(async () => { root.render(<FeedbackProvider><V6Look><V6Shell earlier={v6 => <Earlier v6={v6} />} /></V6Look></FeedbackProvider>); });
    await act(async () => { await vi.advanceTimersByTimeAsync(START_LIMIT_MS - 100); }); expect(shown()).not.toContain('EARLIER');
    await act(async () => { await vi.advanceTimersByTimeAsync(200); }); expect(shown()).toContain('EARLIER Today');
    await act(async () => { answer('b_review'); await vi.advanceTimersByTimeAsync(10); }); expect(shown()).toContain('EARLIER Today');
  } finally { vi.useRealTimers(); }
});
it('a preview for a coach whose gender is known starts with that avatar, not the neutral one; a chosen avatar and theme are kept', async () => {
  const Avatar = () => { const l = useLook(); return <i>{l.chosen.avatar} {l.chosen.theme}; </i>; };
  lanes.classes = { screens: { classes: () => <div><Avatar /><LookPreview coach={{ gender: 'F' }}><Avatar /></LookPreview><LookPreview coach={{ gender: 'M' }}><Avatar /></LookPreview></div> } };
  await mount(); await act(async () => { bridge!.take('Schedule'); });
  expect(shown()).toBe('n1 drawing.studio-peach; f1 drawing.studio-peach; m1 drawing.studio-peach; ');
  act(() => root.unmount()); root = createRoot(host); account({ load: async () => ({ coach: { name: 'Ananya', subjects: ['drawing'], gender: 'F' }, saved: { avatar: 'n2', theme: 'drawing.ink-night' } }), save: async () => undefined });
  await mount(); await act(async () => { bridge!.take('Schedule'); }); expect(shown()).toBe('n2 drawing.ink-night; n2 drawing.ink-night; n2 drawing.ink-night; ');
});
it('the kill switch shows the earlier app and nothing of V6', async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'off'; await mount(); expect(bridge).toBeNull(); expect(shown()).toBe('EARLIER Today'); });
it('work that ends on a screen the coach has left does not move them, and leaves the question about unsaved words alone', async () => {
  let done!: () => void; const Slow = () => { const s = useShell(); return <div>V6 SLOW<button aria-label="save" onClick={() => { void new Promise<void>(r => { done = r; }).then(() => { s.replace('today'); s.back(); s.go('class', { id: 'late' }); }); }} /><button aria-label="back" onClick={s.back} /></div>; };
  lanes.classes = { screens: { classes: Classes, class: Slow } }; await mount(); await act(async () => { bridge!.take('Schedule'); }); await click('class'); await click('save'); await click('back'); expect(shown()).toContain('V6 CLASSES'); await click('type');
  await act(async () => { done(); }); await flush(); expect(shown()).toContain('V6 CLASSES'); expect(document.body.textContent).not.toContain('Leave without saving?');
  await click('class'); expect(document.body.textContent).toContain('Leave without saving?'); // still guarded
});
it('two moves in one tap both count', async () => {
  const Twice = () => { const s = useShell(); return <div>V6 TWICE<button aria-label="two" onClick={() => { s.tab('today'); s.go('class', { id: 'after' }); }} /></div>; };
  lanes.classes = { screens: { classes: Twice, class: Class } }; await mount(); await act(async () => { bridge!.take('Schedule'); }); await click('two'); expect(shown()).toContain('V6 CLASS after');
});
