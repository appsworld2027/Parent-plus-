// @vitest-environment happy-dom
// W4 Growth studio UI, lane L4b (requirements 6.01–6.10). Compared with the V4+ prototype route 'growth'
// ("Imagine the possibilities"). Behind the personalisedSpace flag (enabled prop, default off). Data comes only from the
// Growth Engine (src/possibilities, read-only here); the screen lays it out, keeps every "to consider" label and the
// evidence, and never claims demand (PRD P3, P4). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { themeFor, V4_THEME } from '../../src/identity';
import { copyClaimError, FREE_WINDOW_LABEL, freeWindows, onlineNotSuggested, opportunities, SAFETY_NOTE, trialConcept, type BatchDraft } from '../../src/possibilities';
import { FreeWindows, GrowthStudio, OpportunityCard } from '../../src/possibilities/ui';
import { ananya, batch, NOW, TZ, weekly } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing'), gymnastics = getPack('gymnastics'), general = getPack('general');
const theme = themeFor({ themeKey: 'drawing' as never });
const schedule = { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ };
// A full week (07:00–20:00 every day, in four sessions) leaves no free block of 60 minutes.
const full = { batches: [batch('f1', 'Full Day')], sessions: [0, 1, 2, 3, 4, 5, 6].flatMap(d => ['07:00', '11:00', '15:00'].flatMap(t => weekly('f1', [d], t, 300, '2026-12-14', 28))), now: NOW, timezone: TZ };
const noop = () => {};
type Props = React.ComponentProps<typeof GrowthStudio>;
const props = (over: Partial<Props> = {}): Props => ({ enabled: true, pack: drawing, schedule, theme, onTurnIntoBatch: noop, onOpenSimulator: noop, ...over });
const html = (over: Partial<Props> = {}) => renderToStaticMarkup(<GrowthStudio {...props(over)} />);
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const textOf = (h: string) => decode(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

describe('flag (personalisedSpace) and layout vs prototype route "growth"', () => {
  it('renders nothing when the flag is off (V4 unchanged)', () => {
    expect(html({ enabled: false })).toBe('');
  });
  it('prototype head and hero: "Imagine the possibilities", "Something new to teach.", "Ideas to explore at your own pace.", eyebrow "SOMETHING TO CONSIDER"', () => {
    const t = textOf(html());
    for (const s of ['Imagine the possibilities', 'Something new to teach.', 'Ideas to explore at your own pace.', 'SOMETHING TO CONSIDER']) expect(t).toContain(s);
  });
});

describe('6.01 free windows', () => {
  it('lists every free block from the engine with day and times, under the honest label', () => {
    const t = textOf(html());
    expect(t).toContain(FREE_WINDOW_LABEL);
    const ws = freeWindows(schedule);
    expect(ws.length).toBeGreaterThan(0);
    for (const w of ws) expect(t).toContain(`${w.day} ${w.from}–${w.to}`);
    expect(t).toContain('we only see your Coach Plus schedule');
    expect(t).not.toMatch(/\bavailab/i);
  });
  it('empty state: no free block of an hour → says so plainly, no invented time', () => {
    expect(freeWindows(full)).toEqual([]);
    const t = textOf(renderToStaticMarkup(<FreeWindows windows={[]} theme={theme} />));
    expect(t).toContain('No free block of an hour or more between 07:00 and 20:00 in your Coach Plus schedule.');
  });
});

describe('6.02–6.09 opportunity cards', () => {
  it('shows every idea the engine returns, each labelled "to consider" with its evidence (drawing, April)', () => {
    const ops = opportunities(drawing, freeWindows(schedule), { month: 4 });
    const kinds = new Set(ops.map(o => o.kind));
    for (const k of ['weekend', 'one_to_one', 'short', 'trial', 'seasonal', 'advanced', 'online', 'complementary']) expect(kinds).toContain(k); // 6.02–6.09
    const h = html({ month: 4 }), t = textOf(h);
    for (const o of ops) { expect(t).toContain(o.title); expect(t).toContain(o.evidence); }
    expect((t.match(/to consider/g) ?? []).length).toBeGreaterThanOrEqual(ops.length);
  });
  it('6.02 weekend ideas appear only when a weekend block is free', () => {
    const weekdaysOnly = freeWindows(schedule).filter(w => !w.weekend);
    expect(textOf(renderToStaticMarkup(<GrowthStudio {...props()} />))).toContain('Weekend watercolour workshop');
    const ops = opportunities(drawing, weekdaysOnly);
    expect(ops.some(o => o.kind === 'weekend')).toBe(false);
    expect(textOf(html({ schedule: full }))).not.toContain('Weekend watercolour workshop');
  });
  it('6.06 seasonal ideas follow the month: summer camp in April, festive programme in October, none in July', () => {
    expect(textOf(html({ month: 4 }))).toContain('Summer art camp');
    const oct = textOf(html({ month: 10 }));
    expect(oct).toContain('Festive art programme'); expect(oct).not.toContain('Summer art camp');
    const jul = textOf(html({ month: 7 }));
    expect(jul).not.toContain('Summer art camp'); expect(jul).not.toContain('Seasonal');
  });
  it('6.05 trial class: minutes, every stage with its minutes, from the first roadmap session', () => {
    const tr = trialConcept(drawing);
    if (!tr.available) throw new Error(tr.reason); // narrow (trialConcept may return 'no safe trial', #465)
    const t = textOf(html());
    expect(t).toContain(`Trial class · ${tr.minutes} minutes`);
    for (const s of tr.stages) expect(t).toContain(`${s.title} · ${s.minutes} min`);
  });
  it('6.05 physical pack without age band and equipment: says the plan is general and shows "Supervise closely"', () => {
    const t = textOf(html({ pack: gymnastics, ageBand: '3-5' as never })); // no age gives no gymnastics trial (P147 all-ages rule); kit still unknown
    expect(trialConcept(gymnastics, { ageBand: '3-5' })).toMatchObject({ available: true, specific: false });
    expect(t).toContain(SAFETY_NOTE);
    expect(t).toContain('Add the age band and equipment to see specific exercises.');
    const set = textOf(html({ pack: gymnastics, ageBand: '6-8' as never, equipment: ['open floor space', 'mats'] }));
    expect(set).not.toContain('Add the age band and equipment to see specific exercises.');
    expect(set).toContain(SAFETY_NOTE);
  });
  it('6.08 online: shown where the pack allows; gymnastics shows the reason instead', () => {
    expect(textOf(html())).toContain('Online or hybrid classes');
    const g = textOf(html({ pack: gymnastics }));
    expect(g).not.toContain('Online or hybrid classes');
    expect(g).toContain(onlineNotSuggested(gymnastics)!);
  });
  it('the general pack still renders a complete screen (no subject-specific claims)', () => {
    const t = textOf(html({ pack: general }));
    expect(t).toContain('Trial class');
    expect(t).toContain('What could your classes look like?');
  });
});

describe('honest copy (P3, P4; copyClaimError)', () => {
  it('no claim of demand, interest or availability, and no count of people, on any pack and month', () => {
    for (const pack of [drawing, gymnastics, general, getPack('phonetics')]) for (const month of [1, 4, 7, 10]) {
      const t = textOf(html({ pack, month }));
      expect(t).not.toMatch(/\b(demand|popular|trending|asked for|waiting list|income|profit|availability|available)\b/i);
      expect(copyClaimError(t.replace(/\d/g, ''), [])).toBeNull();
    }
  });
});

describe('6.10 turn into a batch', () => {
  let host: HTMLDivElement, root: Root;
  beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });

  it('each convertible idea has "Turn into a batch draft"; the trial has no such button; tapping hands the pre-filled draft and saves nothing', async () => {
    const onTurn = vi.fn<(d: BatchDraft) => void>();
    await act(async () => { root.render(<GrowthStudio {...props({ onTurnIntoBatch: onTurn, typicalMinutes: 50 })} />); });
    const ops = opportunities(drawing, freeWindows(schedule));
    const buttons = [...host.querySelectorAll('[aria-label^="Turn into a batch draft: "]')] as HTMLElement[];
    expect(buttons.length).toBe(ops.filter(o => o.draft).length);
    expect(host.querySelector('[aria-label="Turn into a batch draft: Trial class"]')).toBeNull();
    const sprint = host.querySelector('[aria-label="Turn into a batch draft: Two-week sketching sprint"]') as HTMLElement;
    await act(async () => { sprint.click(); });
    expect(onTurn).toHaveBeenCalledWith({ name: 'Two-week sketching sprint', minutes: 50, programmeWeeks: 2, saved: false });
  });
  it('"What could your classes look like?" opens the simulator', async () => {
    const onOpen = vi.fn();
    await act(async () => { root.render(<GrowthStudio {...props({ onOpenSimulator: onOpen })} />); });
    (host.querySelector('[aria-label="What could your classes look like? Explore a simple scenario"]') as HTMLElement).click();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
  it('a single card renders on its own and an idea without a draft has no convert button', () => {
    const trial = opportunities(drawing, []).find(o => o.kind === 'trial')!;
    const h = renderToStaticMarkup(<OpportunityCard opportunity={trial} theme={V4_THEME} onTurnIntoBatch={noop} />);
    expect(textOf(h)).toContain('Trial class');
    expect(h).not.toContain('Turn into a batch draft');
  });
});

describe('accessibility', () => {
  it('every button is labelled and at least 44 px high; headings are marked', () => {
    const h = html({ month: 4 });
    const buttons = h.match(/<[^>]*role="button"[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(5);
    for (const b of buttons) expect(b).toMatch(/aria-label="[^"]+"/);
    expect((h.match(/min-height:44px/g) ?? []).length).toBeGreaterThanOrEqual(buttons.length);
    expect(h).toContain('role="heading"');
  });
});
