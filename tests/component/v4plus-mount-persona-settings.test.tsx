// @vitest-environment happy-dom
// L13 mount 1 (W2.5 mount; requirements 1.10, 2.08, 2.10, 1.05): the shared personalisedSpace flag loader (one coach_persona
// read per signed-in coach, fail closed) and the "Your personal style" entry in Settings that opens PersonaSettings.
// Placement follows the V4+ prototype card 'Your personal style' → route 'settings' ("Make it yours"). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null })); // the mount index also exports the Today mount (TodayTop → services)
import { PersonaSettingsEntry, PersonaSettingsGate, PersonaSettingsHost, SpaceFlagProvider, useSpaceFlag } from '../../src/space/mount';
import { ananya } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const USER = 'coach-ananya-fictional';

function fakeClient(row: Record<string, unknown> | null, opts: { failRead?: boolean; throwRead?: boolean } = {}) {
  let reads = 0;
  const client = {
    from: (table: string) => {
      if (opts.throwRead) throw new Error('offline');
      reads += table === 'coach_persona' ? 1 : 0;
      const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
      b.then = (res: (r: unknown) => unknown) => Promise.resolve(opts.failRead ? { data: null, error: { message: 'offline' } }
        : { data: row ? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {}, ...row } : null, error: null }).then(res);
      return b;
    },
    rpc: async () => ({ data: null, error: null }),
  };
  return { client, reads: () => reads };
}

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
async function render(el: React.ReactElement) { await act(async () => { root.render(el); }); await tick(); await tick(); }

function FlagProbe() { const f = useSpaceFlag(); return <span data-testid="probe">{f.ready ? (f.enabled ? 'on' : 'off') : 'loading'}</span>; }
const probe = () => host.querySelector('[data-testid="probe"]')!.textContent;

beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('SpaceFlagProvider: one flag read per coach, fail closed', () => {
  it('is off by default without a provider (V4 unchanged)', async () => {
    await render(<FlagProbe />);
    expect(probe()).toBe('off');
  });
  it('turns on from coach_persona.prefs.space = true', async () => {
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}><FlagProbe /><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('on');
    expect(f.reads()).toBe(1);
  });
  it('stays off when prefs.space is not exactly true, or there is no row', async () => {
    const f = fakeClient({ prefs: { space: 'true' } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
    const g = fakeClient(null);
    await render(<SpaceFlagProvider client={g.client} userId="other-coach"><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
  });
  it('fails closed on a read error or a thrown client', async () => {
    await render(<SpaceFlagProvider client={fakeClient({ prefs: { space: true } }, { failRead: true }).client} userId={USER}><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
    await render(<SpaceFlagProvider client={fakeClient({ prefs: { space: true } }, { throwRead: true }).client} userId="c2"><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
  });
  it('fails closed with no client or no signed-in coach, and reads nothing', async () => {
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={null} userId={USER}><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
    await render(<SpaceFlagProvider client={f.client} userId={undefined}><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
    expect(f.reads()).toBe(0);
  });
  it('env off wins over prefs and reads nothing; env on needs no read', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
    expect(f.reads()).toBe(0);
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    const g = fakeClient(null);
    await render(<SpaceFlagProvider client={g.client} userId="c3"><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('on');
    expect(g.reads()).toBe(0);
  });
  it('reads again for a different coach (no leak of one coach\'s flag to another)', async () => {
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('on');
    const g = fakeClient({ prefs: {} });
    await render(<SpaceFlagProvider client={g.client} userId="coach-b-fictional"><FlagProbe /></SpaceFlagProvider>);
    expect(probe()).toBe('off');
  });
});

describe('PersonaSettingsEntry in Settings (prototype card "Your personal style")', () => {
  it('flag on: shows the entry and opening it calls onOpen', async () => {
    let opened = 0;
    await render(<SpaceFlagProvider client={fakeClient({ prefs: { space: true } }).client} userId={USER}><PersonaSettingsEntry onOpen={() => { opened++; }} /></SpaceFlagProvider>);
    expect(host.textContent).toContain('Your personal style');
    expect(host.textContent).toContain('Avatar, theme, language and teaching style');
    await act(async () => { q('Your personal style')!.click(); });
    expect(opened).toBe(1);
  });
  it('flag off: nothing is shown', async () => {
    await render(<SpaceFlagProvider client={fakeClient({ prefs: {} }).client} userId={USER}><PersonaSettingsEntry onOpen={() => undefined} /></SpaceFlagProvider>);
    expect(host.textContent).toBe('');
    await render(<PersonaSettingsEntry onOpen={() => undefined} />);
    expect(host.textContent).toBe('');
  });
  it('while the flag is loading: nothing is shown (fail closed)', async () => {
    const pending = { from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => new Promise(() => undefined); return b; }, rpc: async () => ({ data: null, error: null }) };
    await render(<SpaceFlagProvider client={pending} userId={USER}><PersonaSettingsEntry onOpen={() => undefined} /></SpaceFlagProvider>);
    expect(host.textContent).toBe('');
  });
});

describe('PersonaSettingsHost opens "Make it yours"', () => {
  it('flag on: renders PersonaSettings with the coach\'s batches and a working Back', async () => {
    let back = 0;
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}>
      <PersonaSettingsHost client={f.client} userId={USER} coachName="Ananya Rao" role="owner" loadBatches={async () => ananya.batches} loadNames={async () => ({ roster: ['Ria Sharma'], profileName: 'Ananya Rao' })} onBack={() => { back++; }} />
    </SpaceFlagProvider>);
    expect(host.textContent).toContain('Make it yours');
    expect(host.textContent).toContain('Ananya');
    await act(async () => { q('Back')!.click(); });
    expect(back).toBe(1);
  });
  it('a failed batch load still opens settings (subject falls back to suggested)', async () => {
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}>
      <PersonaSettingsHost client={f.client} userId={USER} coachName="Ananya Rao" role="owner" loadBatches={async () => { throw new Error('offline'); }} loadNames={async () => ({ roster: [], profileName: 'Ananya Rao' })} onBack={() => undefined} />
    </SpaceFlagProvider>);
    expect(host.textContent).toContain('Make it yours');
  });
  it('QA #477 MEDIUM: if the learner names cannot load, the screen says so and never opens with the child check off', async () => {
    const f = fakeClient({ prefs: { space: true } });
    await render(<SpaceFlagProvider client={f.client} userId={USER}>
      <PersonaSettingsHost client={f.client} userId={USER} coachName="Ananya Rao" role="owner" loadBatches={async () => ananya.batches} loadNames={async () => null} onBack={() => undefined} />
    </SpaceFlagProvider>);
    expect(host.textContent).toContain('Could not load your learners. Try again.');
    expect(host.textContent).not.toContain('Make it yours');
  });
  it('flag off: renders nothing', async () => {
    const f = fakeClient({ prefs: {} });
    await render(<SpaceFlagProvider client={f.client} userId={USER}>
      <PersonaSettingsHost client={f.client} userId={USER} coachName="Ananya Rao" role="owner" loadBatches={async () => ananya.batches} loadNames={async () => ({ roster: ['Ria Sharma'], profileName: 'Ananya Rao' })} onBack={() => undefined} />
    </SpaceFlagProvider>);
    expect(host.textContent).toBe('');
  });
});

// QA #477 round 2 MEDIUM: the Today settings entry used the Today roster, which is [] on load, on an academy switch or after
// a failure. PersonaSettingsGate loads the name context first; nothing opens (so nothing saves) until it has loaded.
describe('PersonaSettingsGate', () => {
  it('while loading: renders nothing (no screen, no save)', async () => {
    let seen = 0;
    await render(<PersonaSettingsGate loadNames={() => new Promise(() => undefined)}>{() => { seen++; return <i>open</i>; }}</PersonaSettingsGate>);
    expect(seen).toBe(0); expect(host.textContent).toBe('');
  });
  it('loaded: renders with the loaded roster and profile name (never a stand-in [])', async () => {
    const got: unknown[] = [];
    await render(<PersonaSettingsGate loadNames={async () => ({ roster: ['Ria Sharma'], profileName: 'Ria Kapoor' })}>{n => { got.push(n); return <i>open</i>; }}</PersonaSettingsGate>);
    expect(got.at(-1)).toEqual({ roster: ['Ria Sharma'], profileName: 'Ria Kapoor' }); expect(host.textContent).toBe('open');
  });
  it('failed (null or throw): says so and never opens', async () => {
    for (const load of [async () => null, async () => { throw new Error('offline'); }]) {
      await render(<PersonaSettingsGate loadNames={load}>{() => <i>open</i>}</PersonaSettingsGate>);
      expect(host.textContent).toContain('Could not load your learners. Try again.'); expect(host.textContent).not.toContain('open');
    }
  });
});

