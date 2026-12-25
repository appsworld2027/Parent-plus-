// @vitest-environment happy-dom
// V6-XSC-50, 51 and 52: the V6 look over the same engine. Every behaviour test written for the earlier cards runs here again on the V6 ones, word for word:
// the earlier component is swapped for the V6 one, nothing else changes. The look itself is measured in testing/v6/x_staff.spec.ts.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
const v6 = vi.hoisted(() => ({ drawn: {} as Record<string, number>, part: {} as Record<string, unknown> }));
const swap = vi.hoisted(() => (name: string) => (props: object) => { v6.drawn[name] = (v6.drawn[name] ?? 0) + 1; return React.createElement(v6.part[name] as React.ComponentType, props); });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
// The list of children, only for the names that could not be checked: none here.
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people: null, academy: null }) }));
vi.mock('../../src/staff/StaffRolesCard', async actual => ({ ...await actual<object>(), StaffRolesCard: swap('AdminAndCoaches') }));
vi.mock('../../src/staff/AssistantsCard', async actual => ({ ...await actual<object>(), AssistantsCard: swap('Assistants') }));
vi.mock('../../src/spaces/InviteCoachCard', async actual => ({ ...await actual<object>(), InviteCoachCard: swap('InviteCoach') }));
vi.mock('../../src/spaces/ConfirmChangesCard', async actual => ({ ...await actual<object>(), ConfirmChangesCard: swap('ConfirmChanges') }));
vi.mock('../../src/messages/MessageThread', async actual => ({ ...await actual<object>(), MessageThread: swap('Conversation') }));
import { Conversation } from '../../src/v6/extra/Conversation';
import { AdminAndCoaches, Assistants, ConfirmChanges, InviteCoach, Staff } from '../../src/v6/extra/Staff';
Object.assign(v6.part, { AdminAndCoaches, Assistants, ConfirmChanges, InviteCoach, Conversation });
import './StaffRoles.interact.test';
import './StaffAssistant.interact.test';
import './fb16s4ui.test';
import './MessageThread.interact.test';
import './MessageThread.v4.interact.test';
import './messages.signedOut.test';

it('the tests above drew the V6 parts', () => { for (const name of Object.keys(v6.part)) expect(v6.drawn[name], name).toBeGreaterThan(0); });
it('the page is the owner’s: the four cards in the earlier order; an Admin, a coach and nobody signed in see one line and no card (D-04)', () => {
  const html = (role: string | null) => renderToStaticMarkup(<Staff academy={role ? { id: 'a', role } as never : null} client={null} />);
  const at = ['Staff and roles', 'Admin and coaches', 'Confirm changes', 'Invite a coach', 'Assistants'].map(t => html('owner').indexOf(`>${t}<`)); expect(at.every(i => i >= 0)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at);
  for (const role of ['admin', 'coach', 'unknown']) { expect(html(role)).toContain('Only the owner manages staff.'); expect(html(role)).not.toContain('Admin and coaches'); expect(html(role)).not.toContain('Assistants'); }
  expect(html(null)).toContain('Sign in to manage staff.');
});
// The earlier cards' tests do not look at the days, so the V6 way of writing them is held here.
it('staff, invites, assistants and messages write days as V6 does', async () => {
  const lists: Record<string, unknown> = {
    list_staff: [{ id: 's1', email: 'asha.admin@example.test', role: 'admin', granted_at: '2026-11-01T00:00:00Z', batches: [] }],
    list_coach_invites: [{ id: 'i1', created_at: '2026-12-16T00:00:00Z', expires_at: '2026-12-30T00:00:00Z', email: null, profile: { name: 'Fictional Meera' }, class_name: 'Clay', status: 'pending' }],
    list_assistants: [{ id: 'g1', email: 'tara@example.test', granted_at: '2026-11-01T00:00:00Z', expires_at: '2027-01-15T00:00:00Z', revoked_at: null, status: 'active', batches: [] }],
    list_assistant_invites: [{ id: 'i2', created_at: '2026-11-30T00:00:00Z', expires_at: '2026-12-07T00:00:00Z', valid_days: 90, status: 'pending', batches: [] }],
  };
  const rows = [{ id: 'm1', sender: 'parent', body: 'Fictional words', created_at: '2026-11-30T20:00:00Z' }];
  const from = (table: string) => { const q: Record<string, unknown> = { then: (f: (r: unknown) => unknown) => Promise.resolve({ data: table === 'family_messages' ? rows : [], error: null }).then(f) }; for (const k of ['select', 'eq', 'order', 'limit', 'maybeSingle']) q[k] = () => q; return q; };
  const client = { from, rpc: async (name: string) => ({ data: lists[name] ?? null, error: null }) } as never, loadBatches = async () => [];
  const host = document.body.appendChild(document.createElement('div')), root = createRoot(host);
  await act(async () => { root.render(<><AdminAndCoaches role="owner" academy="a" client={client} loadBatches={loadBatches} /><InviteCoach academy="a" client={client} loadBatches={loadBatches} /><Assistants academy="a" client={client} loadBatches={loadBatches} />
    <Conversation student="k1" link="l" role="coach" otherName="Fictional Parent" timezone="Asia/Kolkata" client={client} /></>); });
  for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); });
  for (const day of ['Sun, 1 Nov 2026', 'Wed, 30 Dec 2026', 'Fri, 15 Jan 2027', 'Mon, 7 Dec 2026', 'Fictional Parent · Tue, 1 Dec, 01:30']) expect(host.textContent).toContain(day);
  await act(async () => { root.unmount(); }); host.remove();
});
// QA-DEF-13523: 00:30 in Kolkata is still the day before in UTC. The page counts the academy's days, whatever the phone is set to.
it('staff, invites and assistants count the academy’s days', async () => {
  const lists: Record<string, unknown> = {
    list_staff: [{ id: 's1', email: 'asha.admin@example.test', role: 'admin', granted_at: '2026-12-22T19:00:00Z', batches: [] }], list_pending_changes: [],
    list_coach_invites: [{ id: 'i1', created_at: '2026-12-16T00:00:00Z', expires_at: '2026-12-25T19:00:00Z', email: null, profile: { name: 'Fictional Meera' }, class_name: 'Clay', status: 'pending' }],
    list_assistants: [{ id: 'g1', email: 'tara@example.test', granted_at: '2026-11-01T00:00:00Z', expires_at: '2026-12-29T19:00:00Z', revoked_at: null, status: 'active', batches: [] }],
    list_assistant_invites: [{ id: 'i2', created_at: '2026-11-30T00:00:00Z', expires_at: '2027-01-05T19:00:00Z', valid_days: 90, status: 'pending', batches: [] }],
  };
  const client = { from: () => { throw new Error('not asked'); }, rpc: async (name: string) => ({ data: lists[name] ?? null, error: null }) } as never;
  for (const [timezone, days] of [['Asia/Kolkata', ['Wed, 23 Dec 2026', 'Sat, 26 Dec 2026', 'Wed, 30 Dec 2026', 'Wed, 6 Jan 2027']], ['America/New_York', ['Tue, 22 Dec 2026', 'Fri, 25 Dec 2026', 'Tue, 29 Dec 2026', 'Tue, 5 Jan 2027']]] as const) {
    const host = document.body.appendChild(document.createElement('div')), root = createRoot(host);
    await act(async () => { root.render(<Staff academy={{ id: 'a', role: 'owner', timezone }} client={client} loadBatches={async () => []} />); }); for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); });
    for (const day of days) expect(host.textContent, timezone).toContain(day); await act(async () => { root.unmount(); }); host.remove();
  }
});
