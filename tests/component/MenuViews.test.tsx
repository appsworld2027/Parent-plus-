// @vitest-environment happy-dom
// QA-DEF-902 / QA-DEF-2208 / QA-DEF-2506 (P104): the v4 menu pages V.paths, V.updates, V.quick and the Today Speak launcher (V.speak).
// Fictional data only; loaders are injected, no backend.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id', default: {} }));
import { PathsView, QuickView, UpdatesView } from '../../src/menu/MenuViews';
import { SpeakLauncher, type SpeakDeps } from '../../src/menu/SpeakLauncher';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const render = async (node: React.ReactNode) => { await act(async () => { root.render(<>{node}</>); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

const batches = [{ id: 'b1', name: 'Fiction Clay Club', archived_at: null }, { id: 'b2', name: 'Old Fiction Batch', archived_at: '2026-01-01T00:00:00Z' }, { id: 'b3', name: 'Fiction Dance', archived_at: null }];

describe('PathsView (v4 V.paths)', () => {
  it('lists active batches and opens that batch\'s teaching path', async () => {
    const opened: string[] = [];
    await render(<PathsView academy="ac" load={async () => batches} renderPath={(_a, b) => { opened.push(b); return <span>path editor {b}</span>; }} />);
    expect(text()).toContain('My Teaching Path'); expect(text()).toContain('Fiction Clay Club'); expect(text()).toContain('Fiction Dance');
    expect(text()).not.toContain('Old Fiction Batch');
    expect(text()).toContain('A path is optional.');
    await click('Teaching path for Fiction Dance');
    expect(text()).toContain('path editor b3'); expect(opened).toEqual(['b3']);
    await click('All batches'); expect(text()).toContain('Fiction Clay Club');
  });
  it('empty: asks for a batch first', async () => {
    await render(<PathsView academy="ac" load={async () => []} renderPath={() => null} />);
    expect(text()).toContain('Create a batch first.');
  });
  it('failure: says so, offers Try again, and recovers', async () => {
    let fail = true; const load = vi.fn(async () => { if (fail) throw new Error('x'); return batches; });
    await render(<PathsView academy="ac" load={load} renderPath={() => null} />);
    expect(text()).toContain('could not be loaded'); fail = false;
    await click('Try again'); expect(text()).toContain('Fiction Clay Club');
  });
});

const obs = (id: string, note: string, status: 'draft' | 'recorded', audience: 'student' | 'batch' = 'batch') =>
  ({ id, academy_id: 'ac', batch_id: 'b1', session_id: null, note, status, audience, revision: 1, author_id: 'u', created_at: '2026-11-28T10:00:00Z', updated_at: '2026-11-28T10:00:00Z', recorded_at: null });
describe('UpdatesView (v4 V.updates)', () => {
  it('lists updates with their state and opens the writer', async () => {
    const write = vi.fn();
    await render(<UpdatesView academy="ac" timezone="Asia/Kolkata" onWrite={write} load={async () => [obs('o1', 'Fictional child shaped a bowl', 'recorded', 'student'), obs('o2', 'Batch practised turns', 'draft')]} />);
    expect(text()).toContain('Updates'); expect(text()).toContain('Fictional child shaped a bowl'); expect(text()).toContain('Recorded'); expect(text()).toContain('Draft');
    expect(text()).toContain('One child'); expect(text()).toContain('28 Nov');
    await click('Write update'); expect(write).toHaveBeenCalledTimes(1);
  });
  it('empty and failure states', async () => {
    await render(<UpdatesView academy="ac" timezone="Asia/Kolkata" onWrite={() => {}} load={async () => []} />);
    expect(text()).toContain('No updates yet.');
    await render(<UpdatesView academy="ac2" timezone="Asia/Kolkata" onWrite={() => {}} load={async () => { throw new Error('x'); }} />);
    expect(text()).toContain('Updates could not be loaded');
  });
});

describe('QuickView (v4 V.quick)', () => {
  const deps = { saveBatch: async () => {}, saveChild: async () => {}, saveClass: async () => {} } as any;
  it('shows "Start with one class" even when the coach already has classes', async () => {
    await render(<QuickView academy="ac" timezone="Asia/Kolkata" onReady={() => {}} deps={deps} load={async () => ['Fiction Clay Club']} />);
    expect(text()).toContain('Start with one class'); expect(el('Create my class')).not.toBeNull();
  });
  it('shows no form when existing classes cannot be read (fail closed)', async () => {
    await render(<QuickView academy="ac" timezone="Asia/Kolkata" onReady={() => {}} deps={deps} load={async () => { throw new Error('x'); }} />);
    expect(el('Create my class')).toBeNull(); expect(text()).toContain('could not be loaded');
  });
});

const ctx = (bs: typeof batches) => ({ batches: bs.map(b => ({ ...b, room: '', monthly_fee_paise: 0 })), students: [{ id: 'k1', name: 'Aarav Fiction', age_years: 6, archived_at: null }],
  enrolments: [{ student_id: 'k1', batch_id: 'b1', starts_on: '2020-01-01', ends_on: null }], sessions: [] }) as any;
const speakDeps = (over: Partial<SpeakDeps> = {}): SpeakDeps => ({ loadContext: async () => ctx(batches), loadLinked: async () => new Set(['k1']), upload: async () => ({ voiceNoteId: 'n' }), makeDraft: async () => { throw new Error('x'); }, ...over });
describe('SpeakLauncher (Today Speak feedback opens V.speak)', () => {
  // QA-PC-001 PROVISIONAL (v4 V.speak bsel): no "which class" step; the recorder opens at once and the class is switched by chips on the same screen.
  it('opens the recorder at once on the first active class when there are several; chips switch the class', async () => {
    const uploads: string[] = [];
    await render(<SpeakLauncher academy="ac" timezone="Asia/Kolkata" online onClose={() => {}} deps={speakDeps({ upload: async b => { uploads.push(b); return { voiceNoteId: 'n' }; } })} />);
    expect(text()).not.toContain('Which class are you talking about?');
    expect(text()).toContain('Just talk. We split it by child.'); expect(text()).toContain('Fiction Clay Club · 1 child');
    expect(el('Speak about Fiction Dance')).not.toBeNull(); expect(el('Speak about Old Fiction Batch')).toBeNull();
    expect(el('Speak about Fiction Clay Club')!.getAttribute('aria-selected') ?? el('Speak about Fiction Clay Club')!.getAttribute('aria-pressed')).toBe('true');
    await click('Speak about Fiction Dance');
    expect(text()).toContain('Fiction Dance · 0 children'); expect(text()).toContain('Just talk. We split it by child.');
    expect(text()).not.toContain('Post update');
  });
  it('opens straight on the Speak screen when there is one class', async () => {
    await render(<SpeakLauncher academy="ac" timezone="Asia/Kolkata" online onClose={() => {}} deps={speakDeps({ loadContext: async () => ctx([batches[0]]) })} />);
    expect(text()).toContain('Fiction Clay Club · 1 child');
  });
  it('no classes: says what to do first; failure: nothing is recorded, Try again and Back work', async () => {
    const close = vi.fn();
    await render(<SpeakLauncher academy="ac" timezone="Asia/Kolkata" online onClose={close} deps={speakDeps({ loadContext: async () => ctx([]) })} />);
    expect(text()).toContain('Create a batch and add children first.');
    let fail = true;
    await render(<SpeakLauncher academy="ac2" timezone="Asia/Kolkata" online onClose={close} deps={speakDeps({ loadContext: async () => { if (fail) throw new Error('x'); return ctx([batches[0]]); } })} />);
    expect(text()).toContain('Nothing was recorded or sent.'); fail = false;
    await click('Try again'); expect(text()).toContain('Fiction Clay Club · 1 child');
    await render(<SpeakLauncher academy="ac3" timezone="Asia/Kolkata" online onClose={close} deps={speakDeps({ loadContext: async () => ctx([]) })} />);
    await click('Back'); expect(close).toHaveBeenCalled();
  });
});

describe('loads once per academy (regression: an inline loader must not restart the load on every render)', () => {
  it('QuickView with a fresh loader function on each render still finishes loading and calls it once', async () => {
    let calls = 0;
    const deps = { saveBatch: async () => {}, saveChild: async () => {}, saveClass: async () => {} } as any;
    const view = () => <QuickView academy="ac" timezone="Asia/Kolkata" onReady={() => {}} deps={deps} load={async () => { calls++; return []; }} />;
    await render(view()); await render(view()); await render(view());
    expect(text()).toContain('Start with one class'); expect(calls).toBe(1);
  });
});
