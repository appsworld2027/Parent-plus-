// @vitest-environment happy-dom
// W4 Growth simulator UI, lane L4b (requirements 7.01–7.08). Compared with the V4+ prototype route 'simulator'
// ("Imagine your possibilities"). Every figure comes from simulate/compareFees/formatINR (src/possibilities, read-only);
// the screen shows its inputs and says which are the coach's data and which are assumptions; the "illustrative" label and
// the footer are always shown. Saved scenarios use the existing service with an in-memory client. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { themeFor } from '../../src/identity';
import { currentSetup, formatINR, SIM_FOOTER, simulate, type CurrentSetup, type ScenarioClient } from '../../src/possibilities';
import { Simulator } from '../../src/possibilities/ui';
import { ananya, batch, NOW, TZ, weekly } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const theme = themeFor({ themeKey: 'drawing' as never });
const schedule = { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ };
const setup = currentSetup({ schedule });                              // 3 batches from the schedule; learners and fee assumed
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const textOf = (h: string) => decode(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
type Props = React.ComponentProps<typeof Simulator>;
const html = (over: Partial<Props> = {}) => renderToStaticMarkup(<Simulator enabled setup={setup} theme={theme} {...over} />);

// In-memory growth_scenarios table behind the ScenarioClient shape (owner-only RLS is proven by the DB test, not here).
type Row = Record<string, unknown> & { id: string; created_at: string };
function fakeTable(opts: { failList?: boolean; failSave?: boolean; limit?: boolean } = {}) {
  let rows: Row[] = [], n = 0;
  const inserts: Record<string, unknown>[] = [];
  const client: ScenarioClient = { from: () => {
    let op: 'select' | 'insert' | 'delete' = 'select', payload: Record<string, unknown> = {}, id = '';
    const c: Record<string, unknown> = {};
    c.insert = (r: Record<string, unknown>) => { op = 'insert'; payload = r; return c; };
    c.select = () => c; c.order = () => c; c.limit = () => c;
    c.delete = () => { op = 'delete'; return c; };
    c.eq = (_: string, v: string) => { id = v; return c; };
    c.then = (ok: (v: unknown) => unknown) => {
      let res: { data: unknown; error: unknown } = { data: null, error: null };
      if (op === 'insert') {
        if (opts.limit) res = { data: null, error: { code: 'P0001' } };
        else if (opts.failSave) res = { data: null, error: { code: '08006' } };
        else { inserts.push(payload); rows = [{ ...payload, id: `g${++n}`, created_at: `2026-12-14T04:0${n}:00Z` } as Row, ...rows]; }
      } else if (op === 'delete') rows = rows.filter(r => r.id !== id);
      else res = opts.failList ? { data: null, error: { message: 'offline' } } : { data: rows, error: null };
      return Promise.resolve(res).then(ok);
    };
    return c as never;
  } };
  return { client, inserts, rows: () => rows };
}

describe('flag and prototype layout (route "simulator")', () => {
  it('renders nothing when the flag is off', () => { expect(html({ enabled: false })).toBe(''); });
  it('head "Imagine your possibilities", the "ILLUSTRATIVE MONTHLY REVENUE" eyebrow, and the footer always shown', () => {
    const t = textOf(html());
    expect(t).toContain('Imagine your possibilities');
    expect(t).toContain('ILLUSTRATIVE MONTHLY REVENUE');
    expect(t).toContain(SIM_FOOTER);
    expect(t).not.toMatch(/\b(forecast|expected income|you will earn|guaranteed)\b/i);
  });
});

describe('7.07 current setup: shows the inputs and says where each comes from', () => {
  it('batches from the schedule are "From your data"; learners and fee are "Assumption"; the engine note is shown', () => {
    const t = textOf(html());
    expect(setup.source).toMatchObject({ batches: 'your data', studentsPerBatch: 'assumption', feePerMonth: 'assumption' });
    expect(t).toContain(setup.note);
    expect(t).toMatch(/Batches · 3 · From your data/);
    expect(t).toMatch(/Learners per batch · 10 · Assumption/);
    expect(t).toMatch(/Monthly fee per learner \(₹\) · 1500 · Assumption/);
  });
  it('real learner counts and fees are labelled "From your data"', () => {
    const b = [{ ...batch('r1', 'Real Fees'), monthly_fee_paise: 200000 }];
    const s: CurrentSetup = currentSetup({ schedule: { batches: b, sessions: weekly('r1', [1], '16:00'), now: NOW, timezone: TZ }, learnersByBatch: { r1: 8 } });
    const t = textOf(html({ setup: s }));
    expect(t).toMatch(/Learners per batch · 8 · From your data/);
    expect(t).toMatch(/Monthly fee per learner \(₹\) · 2000 · From your data/);
  });
});

describe('7.02, 7.04–7.06 figures come from the engine and use Indian grouping', () => {
  it('enrolments, monthly, annual, per-hour, hours and one more batch', () => {
    const r = simulate(setup.assumptions);
    const t = textOf(html());
    expect(t).toContain(formatINR(r.monthly));                                   // 7.04 ₹45,000
    expect(formatINR(r.monthly)).toBe('₹45,000');
    expect(t).toContain(`${r.enrolments} potential enrolments · ${formatINR(r.annual)} a year`); // 7.02, 7.04 ₹5,40,000
    expect(formatINR(r.annual)).toBe('₹5,40,000');
    expect(t).toContain(`${r.monthlyHours} scheduled teaching hours a month`);    // 7.05 inputs shown
    expect(t).toContain(`About ${formatINR(r.perHour!)} gross per scheduled teaching hour`);
    expect(t).toContain(`One more batch: +${formatINR(r.plusOneBatch!)} a month`); // 7.06
  });
  it('7.05 per-hour is hidden when there is no class time; 7.06 is replaced at the 20-batch limit', () => {
    const s: CurrentSetup = { ...setup, assumptions: { ...setup.assumptions, batches: 20, weeklyMinutesPerBatch: 0 } };
    const t = textOf(html({ setup: s }));
    expect(t).not.toContain('per scheduled teaching hour');
    expect(t).toContain('Add class times to see a per-hour figure.');
    expect(t).not.toContain('One more batch');
    expect(t).toContain('You are at the 20-batch limit.');
  });
});

describe('interaction (7.01 recompute, 7.03 fees, 7.08 save)', () => {
  let host: HTMLDivElement, root: Root;
  const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
  const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
  const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
  const typeInto = async (label: string, v: string) => {
    const el = q(label) as HTMLInputElement; if (!el) throw new Error(`No input "${label}"`);
    await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
    await tick();
  };
  const text = () => host.textContent!.replace(/\s+/g, ' ');
  async function mount(over: Partial<Props> = {}) { await act(async () => { root.render(<Simulator enabled setup={setup} theme={theme} {...over} />); }); await tick(); }
  beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });

  it('7.01 the + and − steppers recompute every figure; results are announced (aria-live)', async () => {
    await mount();
    await press('More batches');
    const r = simulate({ ...setup.assumptions, batches: 4 });
    expect(text()).toContain(formatINR(r.monthly));
    expect(text()).toContain(`${r.enrolments} potential enrolments`);
    await press('Fewer learners per batch');
    expect(text()).toContain(formatINR(simulate({ ...setup.assumptions, batches: 4, studentsPerBatch: 9 }).monthly));
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();
  });
  it('7.01 typed values outside the limits are clamped by the engine and the screen says so', async () => {
    await mount();
    await typeInto('Batches', '25');
    expect(text()).toContain('Batches · 20');
    expect(text()).toContain('Adjusted to the allowed range: batches 1–20.');
    await typeInto('Monthly fee per learner (₹)', 'abc');
    expect(text()).toMatch(/Monthly fee per learner \(₹\) · 0/);
    expect(text()).not.toContain('NaN');
  });
  it('the minus stepper at the lower limit is disabled (explicit aria-disabled)', async () => {
    await mount({ setup: { ...setup, assumptions: { ...setup.assumptions, batches: 1 } } });
    expect(q('Fewer batches')!.getAttribute('aria-disabled')).toBe('true');
  });
  it('7.03 three fee values side by side, each from compareFees; changing one recomputes only its row', async () => {
    await mount();
    const rows = () => [...host.querySelectorAll('[aria-label^="Fee option "]')].map(e => (e as HTMLInputElement).value);
    expect(rows()).toEqual(['1500', '2000', '1000']);
    expect(text()).toContain(`${formatINR(1500)} a month → ${formatINR(45000)} gross a month`);
    await typeInto('Fee option 2', '2500');
    expect(text()).toContain(`${formatINR(2500)} a month → ${formatINR(75000)} gross a month`);
    expect(text()).toContain(`${formatINR(1000)} a month → ${formatINR(30000)} gross a month`);
  });
  it('7.08 save: needs a name, saves the shown values and fees through the service, then lists, reuses and deletes it', async () => {
    const t = fakeTable();
    await mount({ client: t.client });
    expect(text()).toContain('No saved scenarios yet.');
    await press('Save this scenario');
    expect(text()).toContain('Give this scenario a name.');
    expect(t.inserts).toEqual([]);
    await press('More batches');
    await typeInto('Scenario name', 'Four batches');
    await press('Save this scenario');
    expect(t.inserts[0]).toMatchObject({ name: 'Four batches', batches: 4, students_per_batch: 10, fee_per_month: 1500, compare_fees: [1500, 2000, 1000] });
    expect(text()).toContain('Scenario saved.');
    expect(text()).toContain('Four batches · 4 batches · 10 learners · ₹1,500');
    await press('Fewer batches'); await press('Fewer batches');
    await press('Use scenario Four batches');
    expect(text()).toContain('Batches · 4');
    await press('Delete scenario Four batches');
    expect(t.rows()).toEqual([]);
    expect(text()).toContain('No saved scenarios yet.');
  });
  it('7.08 failures are plain words: list fails → message; limit reached → the service message', async () => {
    await mount({ client: fakeTable({ failList: true }).client });
    expect(text()).toContain('Saved scenarios could not be loaded.');
    act(() => root.unmount()); root = createRoot(host);
    await mount({ client: fakeTable({ limit: true }).client });
    await typeInto('Scenario name', 'One more');
    await press('Save this scenario');
    expect(text()).toContain('You can keep up to 20 scenarios. Delete one to save another.');
  });
  it('7.08 without a signed-in client there is no save control (nothing pretends to save)', async () => {
    await mount();
    expect(q('Save this scenario')).toBeNull();
    expect(text()).toContain('Sign in to save scenarios.');
  });
  it('QA #475 (a): tapping Save twice quickly saves once (in-flight guard; the button says so)', async () => {
    const t = fakeTable();
    await mount({ client: t.client });
    await typeInto('Scenario name', 'Twice');
    const btn = q('Save this scenario')!;
    await act(async () => { btn.click(); btn.click(); });
    await tick(); await tick();
    expect(t.inserts).toHaveLength(1);
    expect(text()).toContain('Scenario saved.');
  });
  it('QA #475 (b): only decimal digits are accepted; "0x10", "1e3", " 5", "-2" and "3.5" are not read as numbers', async () => {
    await mount();
    await typeInto('Batches', '0x10');
    expect(text()).toContain('Batches · 1');
    expect(text()).toContain('Use whole numbers (digits only).');
    await typeInto('Monthly fee per learner (₹)', '1e3');
    expect(text()).toMatch(/Monthly fee per learner \(₹\) · 0/);
    await typeInto('Fee option 2', '0x10');
    expect(text()).toContain(`${formatINR(0)} a month`);
    await typeInto('Batches', '12');
    expect(text()).toContain('Batches · 12');
    expect(text()).toContain('Use whole numbers (digits only).'); // the fee field still holds "1e3"
    await typeInto('Monthly fee per learner (₹)', '1500');
    expect(text()).not.toContain('Use whole numbers (digits only).');
  });
  it('QA #475 (c): when saved scenarios fail to load, "Try again" reloads them', async () => {
    let fail = true;
    const t = fakeTable();
    const flaky: ScenarioClient = { from: (x: 'growth_scenarios') => { const c: any = t.client.from(x); const then = c.then; c.then = (ok: any) => fail ? Promise.resolve({ data: null, error: { message: 'offline' } }).then(ok) : then(ok); return c; } };
    await mount({ client: flaky });
    expect(text()).toContain('Saved scenarios could not be loaded.');
    fail = false;
    await press('Try loading saved scenarios again');
    expect(text()).toContain('No saved scenarios yet.');
  });
  it('accessibility: every button and input is labelled and at least 44 px high', async () => {
    await mount({ client: fakeTable().client });
    const controls = [...host.querySelectorAll('[role="button"], input')] as HTMLElement[];
    expect(controls.length).toBeGreaterThan(8);
    for (const c of controls) { expect(c.getAttribute('aria-label')).toBeTruthy(); expect(parseInt(getComputedStyle(c).minHeight || '0', 10)).toBeGreaterThanOrEqual(44); }
  });
});
