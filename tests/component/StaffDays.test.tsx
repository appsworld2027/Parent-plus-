// @vitest-environment happy-dom
// QA-DEF-13523 in the earlier look: 00:30 in Kolkata is still the day before in UTC. The staff cards count the academy's days. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { AssistantAttendance } from '../../src/staff/AssistantAttendance';
import { AssistantsCard } from '../../src/staff/AssistantsCard';
import { StaffRolesCard } from '../../src/staff/StaffRolesCard';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const lists: Record<string, unknown> = {
  list_staff: [{ id: 's1', email: 'asha.admin@example.test', role: 'admin', granted_at: '2026-12-22T19:00:00Z', batches: [] }],
  list_assistants: [{ id: 'g1', email: 'tara@example.test', granted_at: '2026-11-01T00:00:00Z', expires_at: '2026-12-29T19:00:00Z', revoked_at: null, status: 'active', batches: [] }],
  list_assistant_invites: [{ id: 'i2', created_at: '2026-11-30T00:00:00Z', expires_at: '2027-01-05T19:00:00Z', valid_days: 90, status: 'pending', batches: [] }],
};
const client = { from: () => ({}), rpc: async (name: string) => ({ data: lists[name] ?? [], error: null }) } as never, none = async () => [];
const read = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{node}</FeedbackProvider>); }); for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); return host.textContent ?? ''; };
for (const [zone, added, until, link] of [['Asia/Kolkata', 23, '30 Dec 2026', '6 Jan 2027'], [undefined, 23, '30 Dec 2026', '6 Jan 2027'], ['America/New_York', 22, '29 Dec 2026', '5 Jan 2027']] as const) it(`${zone ?? 'no time zone known'}: added, access until and link works until`, async () => {
  const timezone = zone ? { timezone: zone } : {};
  expect(await read(<StaffRolesCard role="owner" academy="a" client={client} loadBatches={none} {...timezone} />)).toContain(`added ${added} Dec 2026`);
  const assistants = await read(<AssistantsCard academy="a" client={client} loadBatches={none} {...timezone} />); expect(assistants).toContain(`access until ${until}`); expect(assistants).toContain(`link works until ${link}`);
  expect(await read(<AssistantAttendance access={{ academy_id: 'a', academy_name: 'Fictional Studio', expires_at: '2026-12-29T19:00:00Z', batches: [], ...timezone }} client={client} />)).toContain(until);
});
