// @vitest-environment happy-dom
// FB16 S4 UI: the owner's Staff and roles page also carries Invite a coach and Confirm changes; nobody else sees them. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/staff/AssistantsCard', () => ({ AssistantsCard: () => <div>ASSISTANTS</div> }));
vi.mock('../../src/staff/StaffRolesCard', () => ({ StaffRolesCard: () => <div>ROLES</div> }));
vi.mock('../../src/spaces/InviteCoachCard', () => ({ InviteCoachCard: ({ academy }: { academy: string }) => <div>INVITE-{academy}</div> }));
vi.mock('../../src/spaces/ConfirmChangesCard', () => ({ ConfirmChangesCard: ({ academy, side }: { academy: string; side: string }) => <div>CHANGES-{academy}-{side}</div> }));
import { StaffView } from '../../src/ui/StaffView';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (academy: any) => { await act(async () => { root.render(<StaffView academy={academy} />); }); return host.textContent ?? ''; };
describe('FB16-S4ui-10 owner pages', () => {
  it('the owner sees Invite a coach and Confirm changes', async () => { const t = await mount({ id: 'a1', role: 'owner' }); expect(t).toContain('INVITE-a1'); expect(t).toContain('CHANGES-a1-owner'); });
  it('Admin, Coach and a missing role see neither', async () => { for (const a of [{ id: 'a1', role: 'admin' }, { id: 'a1', role: 'coach' }, { id: 'a1' }, null]) { const t = await mount(a); expect(t).not.toContain('INVITE'); expect(t).not.toContain('CHANGES'); } });
});
