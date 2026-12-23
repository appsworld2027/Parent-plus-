// @vitest-environment happy-dom
// V6-XSC-50, 51 and 52: the V6 look over the same engine. Every behaviour test written for the earlier cards runs here again on the V6 ones, word for word:
// the earlier component is swapped for the V6 one, nothing else changes. The look itself is measured in testing/v6/x_staff.spec.ts.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
const v6 = vi.hoisted(() => ({ drawn: {} as Record<string, number>, part: {} as Record<string, unknown> }));
const swap = vi.hoisted(() => (name: string) => (props: object) => { v6.drawn[name] = (v6.drawn[name] ?? 0) + 1; return React.createElement(v6.part[name] as React.ComponentType, props); });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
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
