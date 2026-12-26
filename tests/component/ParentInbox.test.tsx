// @vitest-environment happy-dom
// V3 parent inbox minimum: own child's updates, schedule, receipts.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ParentInbox } from '../../src/parent/ParentInbox';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const fb = (id: string, child: string, note: string) => ({ id, child_id: child, reviewed_at: '2026-12-05T10:00:00Z', snapshot: { schema_version: 1, note, academy_name: 'Art', student_name: 'X', recorded_at: '2026-12-05T10:00:00Z', session_id: null, media_ids: [] } });
const show = async (feedback: ReturnType<typeof fb>[], childId: string | undefined | 'none' = 'c1') => { await act(async () => { root.render(<ParentInbox feedback={feedback as never} childId={childId === 'none' ? undefined : childId} childName="Ria" timezone="Asia/Kolkata" />); }); };
const tab = (t: string) => Array.from(host.querySelectorAll('[role=tab]')).find(e => e.textContent === t) as HTMLElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('ParentInbox', () => {
  it('shows only the selected child\'s updates', async () => {
    await show([fb('1', 'c1', 'Ria did well'), fb('2', 'c2', 'Other child secret')]);
    expect(host.textContent).toContain('Ria did well'); expect(host.textContent).not.toContain('Other child secret');
  });
  it('no child selected shows no updates at all', async () => {
    await show([fb('1', 'c1', 'Ria did well')], 'none');
    expect(host.textContent).not.toContain('Ria did well');
  });
  it('Space chooses a tab as Enter does; another key does not (QA-DEF-2203)', async () => {
    await show([]); const press = (key: string) => act(async () => { tab('Schedule').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
    await press('x'); expect(host.textContent).not.toContain('No classes scheduled'); await press(' '); expect(host.textContent).toContain('No classes scheduled');
  });
  it('each tab says whether it is the chosen one (QA-DEF-13743)', async () => {
    await show([]); const chosen = () => ['Updates', 'Schedule', 'Receipts'].map(x => tab(x).getAttribute('aria-selected')); expect(chosen()).toEqual(['true', 'false', 'false']); await act(async () => { tab('Receipts').click(); }); expect(chosen()).toEqual(['false', 'false', 'true']);
  });
  it('updates that could not be read are never called "none yet" (QA-DEF-3701)', async () => {
    const draw = (failed: boolean, feedback: unknown[]) => act(async () => { root.render(<ParentInbox failed={failed} feedback={feedback as never} childId="c1" childName="Ria" timezone="Asia/Kolkata" />); });
    await draw(true, []); expect(host.textContent).toContain('Updates could not be loaded just now.'); expect(host.textContent).not.toContain('No updates yet'); await draw(false, []); expect(host.textContent).toContain('No updates yet'); await draw(true, [fb('1', 'c1', 'Ria did well')]); expect(host.textContent).toContain('Ria did well');
  });
  it('schedule and receipts tabs show honest empty states', async () => {
    await show([]);
    await act(async () => { tab('Schedule').click(); }); expect(host.textContent).toContain('No classes scheduled');
    await act(async () => { tab('Receipts').click(); }); expect(host.textContent).toContain('No receipts');
  });
});
