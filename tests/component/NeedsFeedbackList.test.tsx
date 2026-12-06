// @vitest-environment happy-dom
// QA-DEF-1912 (P104, contract AC-09 changed 6 Dec): "N children need feedback" lists those children; tapping one starts an update for them.
// Also: the session pick that presets the Post form to that child and their batch. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NeedsFeedbackList, feedbackLaunchFor } from '../../src/today/NeedsYou';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const render = async (node: React.ReactNode) => { await act(async () => { root.render(<>{node}</>); }); await flush(); };

const academy = { id: 'a', name: 'Fiction Academy', timezone: 'Asia/Kolkata' } as never;
const student = (id: string, name: string, archived_at: string | null = null) => ({ id, name, age_years: 6, archived_at });
const enrol = (sid: string, batch = 'b1') => ({ id: `e-${sid}`, student_id: sid, batch_id: batch, starts_on: '2020-01-01', ends_on: null });
const recent = (sid: string) => ({ obs: { id: `o-${sid}`, status: 'recorded', recorded_at: new Date().toISOString() } as never, rec: { observation_id: `o-${sid}`, student_id: sid } as never });

describe('NeedsFeedbackList (AC-09)', () => {
  it('lists only the children who need feedback, each as a button named by the child', async () => {
    const pick = vi.fn(); const r = recent('k2');
    await render(<NeedsFeedbackList academy={academy} students={[student('k1', 'Ria Fiction'), student('k2', 'Aarav Fiction'), student('k3', 'Old Fiction', '2026-01-01')]}
      enrolments={[enrol('k1'), enrol('k2'), enrol('k3')]} observations={[r.obs]} recipients={[r.rec]} onPick={pick} />);
    expect(host.querySelector('[role="heading"]')?.textContent).toBe('Children who need feedback');
    expect(el('Ria Fiction')).not.toBeNull(); expect(el('Aarav Fiction')).toBeNull(); expect(el('Old Fiction')).toBeNull();
    await act(async () => { el('Ria Fiction')!.click(); }); expect(pick).toHaveBeenCalledWith('k1');
  });
  it('empty: says everyone has recent feedback', async () => {
    const r = recent('k1');
    await render(<NeedsFeedbackList academy={academy} students={[student('k1', 'Ria Fiction')]} enrolments={[enrol('k1')]} observations={[r.obs]} recipients={[r.rec]} onPick={() => {}} />);
    expect(text()).toContain('Every child has had an update this week.');
  });
  it('feedback error: no list is guessed', async () => {
    await render(<NeedsFeedbackList academy={academy} students={[student('k1', 'Ria Fiction')]} enrolments={[enrol('k1')]} observations={[]} recipients={[]} error="Feedback could not load. Reference: PP-1" onPick={() => {}} />);
    expect(el('Ria Fiction')).toBeNull(); expect(text()).toContain('Feedback could not load.');
  });
});

describe('feedbackLaunchFor: preset the Post form to that child and batch', () => {
  const s = (id: string, batch: string, starts_at: string, status = 'scheduled') => ({ id, batch_id: batch, starts_at, ends_at: starts_at, room: '', status, attendance_revision: 0 }) as never;
  const ctx = (sessions: any[]) => ({ batches: [], students: [], enrolments: [enrol('k1', 'b1'), enrol('k9', 'b2')], sessions }) as never;
  const now = new Date('2026-12-06T12:00:00Z');
  it('picks the child\'s latest started class in their batch (not cancelled, not future, not another batch)', () => {
    const out = feedbackLaunchFor(ctx([s('future', 'b1', '2026-12-07T10:00:00Z'), s('cancel', 'b1', '2026-12-06T09:00:00Z', 'cancelled'), s('other', 'b2', '2026-12-06T10:00:00Z'), s('last', 'b1', '2026-12-05T10:00:00Z'), s('older', 'b1', '2026-12-01T10:00:00Z')]), 'k1', 'Asia/Kolkata', now);
    expect(out).toEqual({ session: expect.objectContaining({ id: 'last' }), students: ['k1'] });
  });
  // P28 review of #358: the preset must not depend on the time of day (AC-09 passed only after the fixture's class had started).
  it('before today\'s class starts: falls back to the child\'s next class in their batch (soonest first, not cancelled)', () => {
    const out = feedbackLaunchFor(ctx([s('later', 'b1', '2026-12-06T18:00:00Z'), s('tomorrow', 'b1', '2026-12-07T10:00:00Z'), s('cxl', 'b1', '2026-12-06T13:00:00Z', 'cancelled'), s('other', 'b2', '2026-12-06T12:30:00Z')]), 'k1', 'Asia/Kolkata', now);
    expect(out).toEqual({ session: expect.objectContaining({ id: 'later' }), students: ['k1'] });
  });
  it('no class at all for that batch, or the child is not enrolled: null', () => {
    expect(feedbackLaunchFor(ctx([s('cxl', 'b1', '2026-12-07T10:00:00Z', 'cancelled')]), 'k1', 'Asia/Kolkata', now)).toBeNull();
    expect(feedbackLaunchFor(ctx([s('x', 'b1', '2026-12-05T10:00:00Z')]), 'nobody', 'Asia/Kolkata', now)).toBeNull();
  });
});
