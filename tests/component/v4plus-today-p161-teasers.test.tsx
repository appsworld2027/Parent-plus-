// @vitest-environment happy-dom
// P161 (3.07 page teaser, 3.08 identity teaser): the Today page card knows the real page state (draft or shared) and opens the
// Class Page preview; the identity card "Made for you to share" appears for coaches who own their identity and opens the
// asset and sharing studio. Fictional data; every source is injected.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { APPROVED_ACTIONS, buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { loadPersonalInput, personalDepsFor, PersonalSpaceTop, type PersonalDeps } from '../../src/today/TodayTop';
import { todayActionTarget } from '../../src/space/mount/actionTarget';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-01T00:00:00.000Z' }, operational: [], page: 'draft', ...over,
});
const sections = (over: Partial<ContextInput> = {}) => composeFeed(buildContext(input(over))).sections;
const academy = { id: 'academy-fictional', timezone: 'Asia/Kolkata', role: 'owner' as const };
const deps = (page?: PersonalDeps['page']): PersonalDeps => ({ roster: async () => ({ batches: ananya.batches, students: [{ archived_at: null }] }), sessions: async () => ananya.sessions, page });
const load = (page?: PersonalDeps['page']) => loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, deps(page));

describe('3.07 page teaser knows the real page state', () => {
  it('shared page → "See your shared page"; draft → "A draft is ready to look at"', () => {
    expect(sections({ page: 'shared' }).find(c => c.type === 'page')).toMatchObject({ title: 'Your own page', description: 'See your shared page', action: { type: 'open:page' } });
    expect(sections({ page: 'draft' }).find(c => c.type === 'page')!.description).toBe('A draft is ready to look at');
  });
  it('the loader reads the page state; a failing or missing reader degrades to none (never an error)', async () => {
    expect((await load(async () => 'shared')).page).toBe('shared');
    expect((await load(async () => 'draft')).page).toBe('draft');
    expect((await load(async () => { throw new Error('rpc'); })).page).toBe('none');
    expect((await load()).page).toBe('none');
  });
  it('personalDepsFor maps get_my_coach_page: shared → shared, off → draft, error or odd data → none', async () => {
    const client = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }), from: () => ({}) }) as never;
    const read = (c: never) => personalDepsFor(c, 'u1').page!('academy-fictional');
    expect(await read(client({ status: 'shared' }))).toBe('shared');
    expect(await read(client({ status: 'off' }))).toBe('draft');
    expect(await read(client(null, { message: 'x' }))).toBe('none');
    expect(await read(client({ status: 'weird' }))).toBe('none');
    expect(await read(client(null))).toBe('none');
  });
  it('tapping the page card opens the Class Page section of the listing screen', () => {
    expect(todayActionTarget({ type: 'open:page' })).toEqual({ screen: 'Listing', listingSection: 'page' });
    expect(todayActionTarget({ type: 'open:students' })).toBeNull();
  });
});

describe('3.08 identity teaser "Made for you to share"', () => {
  it('shows for an independent coach and a home tutor, opens sharing, and is an approved action', () => {
    const card = sections({}).find(c => c.type === 'identity')!;
    expect(card).toMatchObject({ title: 'Made for you to share', action: { type: 'open:sharing' } });
    expect(APPROVED_ACTIONS).toContain('open:sharing');
    expect(card.description).toBe('Publish your page to unlock sharing');
    expect(sections({ page: 'shared' }).find(c => c.type === 'identity')!.description).toBe('Cards, QR, brochure and WhatsApp images');
  });
  it('is hidden before the first batch and for an academy-employed coach (the academy owns the identity)', () => {
    expect(composeFeed(buildContext(input({ batches: [], sessions: [] }))).sections.some(c => c.type === 'identity')).toBe(false);
    const employed = derivePersona({ profileName: ananya.name, batches: ananya.batches, role: 'coach' });
    expect(sections({ persona: employed }).some(c => c.type === 'identity')).toBe(false);
  });
  it('sits below class work and below the other cards', () => {
    const s = sections({}); const i = s.findIndex(c => c.type === 'identity');
    expect(i).toBe(s.length - 1);
    expect(s.findIndex(c => c.type === 'nextClass')).toBeLessThan(i);
  });
  it('opens the sharing studio from Today and can be hidden with Not now', async () => {
    const actions: string[] = [], dismissed: string[] = [];
    await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input({ page: 'shared' })} onAction={a => actions.push(a.type)} onUrgent={() => {}} onDismissed={t => dismissed.push(t)} />); });
    await tick();
    const open = host.querySelector('[aria-label="Made for you to share"]') as HTMLElement;
    await act(async () => { open.click(); });
    expect(actions).toEqual(['open:sharing']);
    await act(async () => { (host.querySelector('[aria-label="Not now: Made for you to share"]') as HTMLElement).click(); }); await tick();
    expect(dismissed).toEqual(['identity']);
    expect(host.querySelector('[aria-label="Made for you to share"]')).toBeNull();
  });
  it('the sharing action opens Settings with the asset studio', () => {
    expect(todayActionTarget({ type: 'open:sharing' })).toEqual({ screen: 'Support', menuView: 'settings', assets: true });
  });
});
