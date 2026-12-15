// @vitest-environment happy-dom
// V4+ W4 lane L12: "Need a different time?" (requirements 4.07 replacement-session suggestions and 4.10 schedule scenario
// preview). Real engines (src/classes/replacementSlots, previewChange) with fictional fixtures. Nothing is created or
// saved by this screen: suggestions are "for your approval" and the preview never saves.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ScheduleChangeV4plus } from '../../src/classes/ScheduleChangeV4plus';
import { scheduleChangeModel, type ScheduleChangeInput } from '../../src/classes/scheduleChangeModelV4plus';
import type { ReplacementSlot } from '../../src/classes/replacementSlots';
import { V4_THEME } from '../../src/identity';
import { copyClaimError } from '../../src/possibilities';
import { ananya, batch, MWF, NOW, session, TZ, weekly } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
// Cancel Little Strokes 4 PM on Wednesday 16 Dec.
const cancelled = ananya.sessions.find(s => s.batch_id === 'a1' && s.starts_at === '2026-12-16T10:30:00.000Z')!;
const base = (over: Partial<ScheduleChangeInput> = {}): ScheduleChangeInput => ({
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], sessionId: cancelled.id, ...over,
});
const html = (input: ScheduleChangeInput, enabled = true) =>
  renderToStaticMarkup(<ScheduleChangeV4plus enabled={enabled} theme={V4_THEME} input={input} onChoose={() => {}} />);
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

describe('flag', () => {
  it('renders nothing when the personalised space is off', () => { expect(html(base(), false)).toBe(''); });
  it('shows the screen title and the class being changed', () => {
    const t = text(html(base()));
    expect(t).toContain('Need a different time?');
    expect(t).toContain('Little Strokes 4 PM · Wednesday, 16 Dec · 16:00');
  });
});

describe('replacement suggestions (4.07)', () => {
  it('up to 3 free slots this week at the same time, nearest first, each "for your approval"', () => {
    const m = scheduleChangeModel(base(), null);
    expect(m.slots.map(s => s.label)).toEqual(['Tuesday, 15 Dec · 16:00–17:00', 'Thursday, 17 Dec · 16:00–17:00', 'Saturday, 19 Dec · 16:00–17:00']);
    const t = text(html(base()));
    expect(t).toContain('Suggested for your approval');
    expect(t).toContain('Nothing is created until you choose and save.');
  });
  it('choosing a slot only hands it back to the caller; rendering never chooses', async () => {
    const chosen: ReplacementSlot[] = [];
    const host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host);
    await act(async () => { root.render(<ScheduleChangeV4plus enabled theme={V4_THEME} input={base()} onChoose={s => chosen.push(s)} />); });
    expect(chosen).toEqual([]);
    await act(async () => { (host.querySelector('[aria-label="Choose Thursday, 17 Dec · 16:00–17:00 (for your approval)"]') as HTMLElement).click(); });
    expect(chosen.map(s => s.date)).toEqual(['2026-12-17']);
    await act(async () => { root.unmount(); });
  });
  it('a holiday or a busy day is never suggested; none free → says so', () => {
    const m = scheduleChangeModel(base({ holidays: [{ on_date: '2026-12-15', name: 'Fictional holiday' }] }), null);
    expect(m.slots.map(s => s.date)).not.toContain('2026-12-15');
    const busy = ['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'].map(d => session('z1', d, '16:00'));
    const full = base({ batches: [...ananya.batches, batch('z1', 'Fictional other batch')], sessions: [...ananya.sessions, ...busy] });
    expect(scheduleChangeModel(full, null).slots).toEqual([]);
    expect(text(html(full))).toContain('No free slot at this time this week. Try a change below.');
  });
  it('an unknown class shows nothing to change', () => {
    expect(text(html(base({ sessionId: 'missing' })))).toContain('This class is no longer on your schedule.');
  });
});

describe('scenario preview (4.10)', () => {
  let host: HTMLDivElement; let root: Root;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  const tap = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };

  it('before a choice: asks for a day; says the preview never saves', () => {
    const t = text(html(base()));
    expect(t).toContain('Pick a day to preview moving this batch.');
    expect(t).toContain('Preview only. Nothing changes until you save.');
  });
  it('moving Wednesday to Tuesday: same load, no new clashes', () => {
    const m = scheduleChangeModel(base(), { toWeekday: 2 });
    expect(m.preview).toEqual({ ok: true, lines: ['Classes a week: 9 → 9', 'Hours a week: 9 → 9'], clashes: [], noClash: 'No new clashes.' });
  });
  it('moving to 17:00 on Monday names the clashing batch and dates', () => {
    const m = scheduleChangeModel(base(), { toWeekday: 1, toTime: '17:00' });
    expect(m.preview?.ok ? m.preview.clashes : null).toEqual(['Clashes with Sketching Juniors 5 PM on 21 Dec, 28 Dec, 4 Jan']);
  });
  it('a bad time is refused with the engine message', () => {
    const m = scheduleChangeModel(base(), { toWeekday: 1, toTime: '25:00' });
    expect(m.preview).toEqual({ ok: false, error: 'Choose a time between 00:00 and 23:59.' });
  });
  it('day chips are labelled, 44 px and report the selected day', async () => {
    await act(async () => { root.render(<ScheduleChangeV4plus enabled theme={V4_THEME} input={base()} onChoose={() => {}} />); });
    await tap('Preview on Tuesday');
    const chip = host.querySelector('[aria-label="Preview on Tuesday"]') as HTMLElement;
    expect(chip.getAttribute('aria-checked')).toBe('true');
    expect(chip.style.minHeight).toBe('44px');
    expect(host.textContent).toContain('Classes a week: 9 → 9');
    expect(host.textContent).toContain('No new clashes.');
    expect(host.querySelector('[aria-label="Time for the preview"]')).not.toBeNull();
  });
});

describe('honest copy and privacy', () => {
  it('no number on the screen is invented (copyClaimError against schedule facts)', () => {
    const t = text(html(base()));
    expect(copyClaimError(t, ['Little Strokes 4 PM', '16:00', '17:00', '15 Dec', '16 Dec', '17 Dec', '19 Dec', '3'])).toBeNull();
  });
  it('no child name or contact on the screen', () => { expect(text(html(base()))).not.toMatch(/@|\+91/); });
});

// QA fix-first (P137 on #473 @a8760402): surviving mutations, missing batch, radio semantics.
describe('QA fixes (4.07, 4.10)', () => {
  // Early Birds at 04:00 IST Mon/Wed/Fri: in UTC those classes fall on the previous day (22:30), so the weekday must be local.
  const early = { batches: [batch('e1', 'Early Birds'), batch('t1', 'Thursday Club')], sessions: [...weekly('e1', MWF, '04:00'), ...weekly('t1', [4], '04:00')] };
  const earlyWed = early.sessions.find(s => s.batch_id === 'e1' && s.starts_at === '2026-12-15T22:30:00.000Z')!;
  const withTuesday = base({ batches: [...ananya.batches, batch('z1', 'Tuesday Painters')], sessions: [...ananya.sessions, ...weekly('z1', [2], '16:00')] });
  let host: HTMLDivElement; let root: Root;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  const tap = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };

  it('the weekday is the coach\'s local day, not the UTC day', () => {
    const m = scheduleChangeModel(base({ ...early, sessionId: earlyWed.id }), { toWeekday: 4 });
    expect(m.classLine).toBe('Early Birds · Wednesday, 16 Dec · 04:00');
    expect(m.preview?.ok ? m.preview.clashes : null).toEqual(['Clashes with Thursday Club on 17 Dec, 24 Dec, 31 Dec, 7 Jan']);
  });
  it('before → after are in that order: adding a Tuesday raises the load', () => {
    expect(scheduleChangeModel(base(), { mode: 'add', toWeekday: 2 }).preview)
      .toEqual({ ok: true, lines: ['Classes a week: 9 → 10', 'Hours a week: 9 → 10'], clashes: [], noClash: 'No new clashes.' });
  });
  it('with a clash, "No new clashes." is not shown', () => {
    const m = scheduleChangeModel(base(), { toWeekday: 1, toTime: '17:00' });
    expect(m.preview).toMatchObject({ ok: true, noClash: null });
  });
  it('the default time is the class\'s own time: moving to Tuesday at 16:00 clashes with Tuesday Painters', async () => {
    expect(scheduleChangeModel(withTuesday, { toWeekday: 2 }).preview).toMatchObject({ clashes: ['Clashes with Tuesday Painters on 22 Dec, 29 Dec, 5 Jan'], noClash: null });
    await act(async () => { root.render(<ScheduleChangeV4plus enabled theme={V4_THEME} input={withTuesday} onChoose={() => {}} />); });
    expect((host.querySelector('[aria-label="Time for the preview"]') as HTMLInputElement).value).toBe('16:00');
    await tap('Preview on Tuesday');
    expect(host.textContent).toContain('Clashes with Tuesday Painters on 22 Dec, 29 Dec, 5 Jan');
    expect(host.textContent).not.toContain('No new clashes.');
  });
  it('a class whose batch is missing or archived: says so, no suggestions and no 0 → 0 preview', () => {
    for (const batches of [ananya.batches.filter(b => b.id !== 'a1'), ananya.batches.map(b => b.id === 'a1' ? { ...b, archived_at: '2026-12-01T00:00:00Z' } : b)]) {
      const m = scheduleChangeModel(base({ batches }), { toWeekday: 2 });
      expect(m.missing).toBe('This batch is no longer active.');
      expect(m.slots).toEqual([]);
      expect(m.preview).toBeNull();
      expect(text(html(base({ batches })))).not.toMatch(/→/);
    }
  });
  it('day and mode pickers are radio groups: role=radio with aria-checked', async () => {
    await act(async () => { root.render(<ScheduleChangeV4plus enabled theme={V4_THEME} input={base()} onChoose={() => {}} />); });
    await tap('Preview on Tuesday');
    const days = host.querySelector('[role="radiogroup"][aria-label="Day for the preview"]')!;
    const tue = days.querySelector('[aria-label="Preview on Tuesday"]')!;
    expect(tue.getAttribute('role')).toBe('radio');
    expect(tue.getAttribute('aria-checked')).toBe('true');
    expect(days.querySelector('[aria-label="Preview on Monday"]')!.getAttribute('aria-checked')).toBe('false');
    const modes = host.querySelector('[role="radiogroup"][aria-label="What to preview"]')!;
    expect(modes.querySelector('[aria-label="Move this class"]')!.getAttribute('aria-checked')).toBe('true');
    await tap('Add a day');
    expect(host.textContent).toContain('Classes a week: 9 → 10');
    expect(modes.querySelector('[aria-label="Add a day"]')!.getAttribute('aria-checked')).toBe('true');
  });
});
