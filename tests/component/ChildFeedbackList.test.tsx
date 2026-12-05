// @vitest-environment happy-dom
// W1-T1: a parent with two children sees only the approved note for the selected child.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ChildFeedbackList } from '../../src/parent/ChildFeedbackList';
import { feedbackForChild, type ParentFeedback } from '../../src/parent/model';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const item = (id: string, child: string, name: string, note: string, at = '2026-11-20T10:00:00Z'): ParentFeedback => ({ id, child_id: child, reviewed_at: at, snapshot: { schema_version: 1, note, academy_name: 'Fictional Academy', student_name: name, recorded_at: at, session_id: null, media_ids: [] } });
const feed = [item('h1', 'c-ria', 'Fictional Ria', 'Ria mixed two colours today.'), item('h2', 'c-dev', 'Fictional Dev', 'Dev traced the letter S.')];
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const show = async (childId: string | undefined, rows = feed) => { await act(async () => { root.render(<ChildFeedbackList feedback={rows} childId={childId} timezone="Asia/Kolkata" />); }); };
describe('ChildFeedbackList', () => {
  it('PR-01 shows only the selected child note and no other child name or text', async () => {
    await show('c-ria');
    expect(host.textContent).toContain('Ria mixed two colours today.');
    expect(host.textContent).not.toContain('Dev'); expect(host.textContent).not.toContain('traced the letter S');
  });
  it('PR-02 switching child switches the note', async () => {
    await show('c-dev'); expect(host.textContent).toContain('Dev traced the letter S.'); expect(host.textContent).not.toContain('Ria');
  });
  it('PR-03 no child selected shows nothing, and an empty feed shows an honest empty line', async () => {
    await show(undefined); expect(host.textContent).not.toContain('Ria'); expect(host.textContent).not.toContain('Dev');
    await show('c-ria', []); expect(host.textContent).toContain('No updates yet');
  });
  it('PR-04 feedbackForChild sorts newest first and ignores other children', () => {
    const rows = feedbackForChild([item('a', 'c1', 'X', 'old', '2026-10-01T00:00:00Z'), item('b', 'c1', 'X', 'new', '2026-11-01T00:00:00Z'), item('c', 'c2', 'Y', 'other')], 'c1');
    expect(rows.map(r => r.id)).toEqual(['b', 'a']); expect(feedbackForChild(feed, undefined)).toEqual([]);
  });
});
