// @vitest-environment happy-dom
// V6-ACT-25, the owner's side: who is asking to join, by name, with Approve and Decline. Nothing shows when nobody is.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LinkRequests } from '../../src/onboarding/LinkRequests';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { Toast } from '../../src/ui/v6/Toast';

vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

function server(decideError?: string, message = '') {
  let open = [{ id: 'r1', coach_name: 'Fictional Coach', requested_at: '2026-12-23T00:00:00Z' }];
  const calls: [string, unknown][] = [];
  return { calls, rpc: async (name: string, args?: Record<string, unknown>) => {
    calls.push([name, args]);
    if (name === 'list_academy_link_requests') return { data: open, error: null };
    if (decideError) return { data: null, error: { code: decideError, message } };
    open = []; return { data: true, error: null };
  } };
}
const show = (client: ReturnType<typeof server>) => act(async () => { root.render(<FeedbackProvider><LinkRequests client={client} academyId="academy-1" /><Toast /></FeedbackProvider>); });
const press = (name: string) => act(async () => { (host.querySelector(`[aria-label="${name}"]`) as HTMLElement).click(); });

describe('requests to join an academy', () => {
  it('names who is asking and approves them', async () => {
    const s = server(); await show(s);
    expect(host.textContent).toContain('Coaches asking to join'); expect(host.textContent).toContain('Fictional Coach');
    await press('Approve');
    expect(s.calls).toContainEqual(['decide_academy_link_request', { target_request: 'r1', p_approve: true }]);
    expect(host.textContent).not.toContain('Fictional Coach');
  });
  it('warns that only a name is shown, so the owner should know the person', async () => {
    await show(server());
    expect(host.textContent).toContain('Approve only someone you know. They see no children until you give them a class.');
  });
  it('says the team is full when it is, not that the coach is unfinished', async () => {
    await show(server('P0409', 'Your team is full')); await press('Approve');
    const said = host.querySelector('[role="alert"]')!.textContent;
    expect(said).toContain('Your team is full.'); expect(said).not.toContain('setting up');
  });
  it('a decision that works takes away what was said about the one before (QA-DEF-13755)', async () => {
    const s = server('P0409'); await show(s); await press('Approve'); expect(host.querySelector('[role="alert"]')).toBeTruthy();
    const good = s.rpc; s.rpc = async (name, args) => (name === 'decide_academy_link_request' ? { data: true, error: null } : good(name, args)); await press('Approve'); expect(host.querySelector('[role="alert"]')).toBeNull();
  });
  it('declines', async () => {
    const s = server(); await show(s); await press('Decline');
    expect(s.calls).toContainEqual(['decide_academy_link_request', { target_request: 'r1', p_approve: false }]);
  });
  it('keeps the request and says why when the coach has not finished setting up', async () => {
    const s = server('P0409'); await show(s); await press('Approve');
    expect(host.textContent).toContain('Fictional Coach'); expect(host.querySelector('[role="alert"]')!.textContent).toContain('They have not finished setting up yet.');
  });
  it('shows nothing when nobody is asking or the database cannot say', async () => {
    await show({ calls: [], rpc: async () => ({ data: null, error: { code: 'PGRST202' } }) } as never);
    expect(host.textContent).toBe('');
  });
});
