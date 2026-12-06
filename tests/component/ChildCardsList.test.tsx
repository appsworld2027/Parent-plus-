// @vitest-environment happy-dom
// V7 S-27 (G7 screens needs-fix, P98): v4 view `cards` — "<Month> child cards": every child with this month's observation count and a pill
// "Little to show" (fewer than 2 observations), "Ready to check" (2 or more) or the card state ("Approved") when the coach approved it.
// Ready cards come first. Tapping a child opens that child's card; Back returns to the list. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ fail: false, cards: [] as any[] }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/reports/ChildCardPanel', () => ({ ChildCardPanel: ({ name }: { name: string }) => `PANEL:${name}` }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const { client } = fakeSupabase(c => {
    if (state.fail && c.table === 'observations') return { error: { message: 'x' } };
    if (c.table === 'students') return { data: [{ id: 's1', name: 'Fictional Aarav' }, { id: 's2', name: 'Fictional Bela' }, { id: 's3', name: 'Fictional Chirag' }] };
    if (c.table === 'observations') return { data: [{ id: 'o1', note: 'a' }, { id: 'o2', note: 'b' }, { id: 'o3', note: 'c' }, { id: 'o4', note: 'd' }] };
    if (c.table === 'observation_recipients') return { data: [{ observation_id: 'o1', student_id: 's2' }, { observation_id: 'o2', student_id: 's2' }, { observation_id: 'o3', student_id: 's1' }, { observation_id: 'o4', student_id: 's3' }, { observation_id: 'o4', student_id: 's1' }] };
    if (c.table === 'child_cards') return { data: state.cards };
    return { data: [] };
  });
  return { supabase: client };
});
import { ChildCardsList, cardPill } from '../../src/reports/ChildCardsList';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { await act(async () => { root.render(<ChildCardsList academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" disabled={false} now={new Date('2026-11-20T10:00:00Z')} />); }); await tick(); };
const rows = () => Array.from(host.querySelectorAll('[role=button]')).map(e => e.getAttribute('aria-label'));
beforeEach(() => { state.fail = false; state.cards = []; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

describe('cardPill (v4 V.cards)', () => {
  it('fewer than 2 observations is "Little to show", 2 or more is "Ready to check", an approved card shows "Approved"', () => {
    expect(cardPill(0, undefined)).toEqual({ label: 'Little to show', tone: 'amber' });
    expect(cardPill(1, undefined)).toEqual({ label: 'Little to show', tone: 'amber' });
    expect(cardPill(2, undefined)).toEqual({ label: 'Ready to check', tone: 'amber' });
    expect(cardPill(0, 'approved')).toEqual({ label: 'Approved', tone: 'green' });
    expect(cardPill(3, 'withdrawn')).toEqual({ label: 'Ready to check', tone: 'amber' });
  });
});
describe('ChildCardsList', () => {
  it('shows the "<Month> child cards" heading and the v4 subtitle', async () => {
    await mount();
    expect(host.textContent).toContain('November child cards');
    expect(host.textContent).toContain('Built from attendance, class topics and your observations. You approve each one.');
  });
  it('lists every child with this month\'s observation count (only notes for that one child), ready cards first', async () => {
    await mount();
    expect(rows()).toEqual(['Open Fictional Bela card, 2 observations, Ready to check', 'Open Fictional Aarav card, 1 observation, Little to show', 'Open Fictional Chirag card, 0 observations, Little to show']);
  });
  it('an approved card shows "Approved" instead', async () => {
    state.cards = [{ student_id: 's3', status: 'approved' }];
    await mount();
    expect(rows()).toContain('Open Fictional Chirag card, 0 observations, Approved');
  });
  it('tapping a child opens that child\'s card; Back returns to the list', async () => {
    await mount();
    await act(async () => { (host.querySelector('[aria-label^="Open Fictional Bela"]') as HTMLElement).click(); }); await tick();
    expect(host.textContent).toContain('PANEL:Fictional Bela');
    await act(async () => { (host.querySelector('[aria-label="Back to child cards"]') as HTMLElement).click(); }); await tick();
    expect(host.textContent).toContain('November child cards'); expect(host.textContent).not.toContain('PANEL:');
  });
  it('a read failure says so and offers Try again (never an empty list)', async () => {
    state.fail = true; await mount();
    expect(host.textContent).toContain('The child cards could not be loaded. Check the connection and try again.');
    state.fail = false;
    await act(async () => { (host.querySelector('[aria-label="Try again"]') as HTMLElement).click(); }); await tick();
    expect(rows().length).toBe(3);
  });
});
