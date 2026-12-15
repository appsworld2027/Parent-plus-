// @vitest-environment happy-dom
// QA L2 (P137 on #462), requirement 10.13: an enquiry from the public page follows the existing V4 path to the end:
// visitor request → Trial requests → time proposed and accepted → enrolled student → Parent Plus invitation for THAT student.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock('../../src/auth/client', () => ({ supabase: db }));
vi.mock('../../src/parent/identity', () => ({ identityFailure: () => 'Could not save.' }));
vi.mock('../../src/parent/ParentConnectionApprovals', () => ({ ParentConnectionApprovals: () => null }));
import { moveToTrials, submitVisitorV4 } from '../../src/visitors/rules';
import { decideTrial, enrolTrialChild, proposeTrialTime } from '../../src/trials/rules';
import { ParentLinkCard } from '../../src/roster/ParentLinkCard';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button],[role=checkbox]')).find(e => e.textContent?.includes(t)) as HTMLElement;
const type = async (label: string, value: string) => { const el = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const ANSWERS: Record<string, unknown> = { submit_visitor_request_v2: true, move_visitor_request_to_trials: 'trial-9', propose_trial_time: true, decide_trial_request: true, enrol_trial_child: 'student-77', issue_parent_link_invite: 'a'.repeat(64) };
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.clearAllMocks();
  db.rpc.mockImplementation(async (n: string) => ({ data: ANSWERS[n] ?? null, error: null }));
  const chain: Record<string, unknown> = {}; chain.select = () => chain; chain.eq = () => chain; chain.then = (f: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(f);
  db.from.mockReturnValue(chain);
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('10.13 enquiry → trial → enrolment → family invite', () => {
  it('10.13 the student enrolled from an enquiry is the one the Parent Plus invitation is issued for', async () => {
    expect(await submitVisitorV4(db, 'f'.repeat(64), { batch: 'b1', kind: 'trial', child: 'Fictional Ria', age: '6', parent: 'Fictional Anita', phone: '98765 43210', note: '' })).toEqual({ ok: true });
    const moved = await moveToTrials(db, 'visitor-1', null); expect(moved).toEqual({ ok: true, trialId: 'trial-9' });
    if (!moved.ok) return;
    expect(await proposeTrialTime(db, moved.trialId, 'Saturday 10:00')).toEqual({ ok: true });
    expect(await decideTrial(db, moved.trialId, 'accepted', '')).toEqual({ ok: true });
    const enrolled = await enrolTrialChild(db, moved.trialId, 'Fictional Anita'); expect(enrolled).toEqual({ ok: true, studentId: 'student-77' });
    if (!enrolled.ok || !enrolled.studentId) return;
    await act(async () => { root.render(<ParentLinkCard academy="academy-1" student={enrolled.studentId!} name="Fictional Ria" disabled={false} onWorking={() => {}} />); });
    await type('Invitation guardian email', 'guardian@example.test');
    await act(async () => { btn('I checked this guardian email').click(); });
    await act(async () => { btn('Create Parent invitation').click(); }); await act(async () => {});
    expect(db.rpc).toHaveBeenCalledWith('issue_parent_link_invite', { target_academy: 'academy-1', target_student: 'student-77', guardian_email: 'guardian@example.test' });
    expect(db.rpc.mock.calls.map(c => c[0])).toEqual(['submit_visitor_request_v2', 'move_visitor_request_to_trials', 'propose_trial_time', 'decide_trial_request', 'enrol_trial_child', 'issue_parent_link_invite']);
  });
});
