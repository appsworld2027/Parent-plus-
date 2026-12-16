// @vitest-environment happy-dom
// V4+ row 15.08 (create side): save-my-batch-as-template, pack starter, and "plan dates from a template" inside RepeatClassesCard.
// Device-only store, flag-gated (personalisedSpace). Applying a template only PLANS dates; nothing is created until the coach taps Create.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
import { RepeatClassesCard } from '../../src/classes/RepeatClassesCard';
import { BatchTemplateApplyList, BatchTemplatePicker, BatchTemplateTools, SpaceFlagProvider } from '../../src/space/mount';
import { loadTemplates, MAX_TEMPLATES, templatesKey } from '../../src/curriculum/batchTemplates';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement, store: Record<string, string>;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`no control ${l}`); await act(async () => { e.click(); }); await tick(); };
const type = async (l: string, v: string) => { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const kv = { getItem: async (k: string) => store[k] ?? null, setItem: async (k: string, v: string) => { store[k] = v; }, removeItem: async (k: string) => { delete store[k]; } };
const flagClient = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const withFlag = (on: boolean, child: React.ReactNode) => <SpaceFlagProvider client={flagClient(on) as never} userId="coach-a">{child}</SpaceFlagProvider>;
const render = async (node: React.ReactNode) => { await act(async () => { root.render(node); }); await tick(); };
const sess = (id: string, startsAt: string, batch = 'b1') => ({ id, batch_id: batch, starts_at: startsAt, ends_at: new Date(Date.parse(startsAt) + 3_600_000).toISOString(), room: 'Studio 2', status: 'scheduled', attendance_revision: 0 });
const NOW = new Date('2026-12-15T06:00:00Z');
const tools = (over: object = {}) => <BatchTemplateTools academy="a" kv={kv} batch={{ id: 'b1', name: 'Saturday Sketching', room: 'Studio 2' }} timezone="Asia/Kolkata" now={NOW} newId={() => 'tpl-new'}
  loadSessions={async () => [sess('s1', '2026-12-05T04:30:00Z'), sess('s2', '2026-12-12T04:30:00Z'), sess('s3', '2026-12-08T04:30:00Z', 'other')] as never} {...over} />;
beforeEach(() => { store = {}; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('15.08 create a template', () => {
  it('flag on: "Save this batch as a template" stores the batch shape (days, time, length, room) and the picker then lists it', async () => {
    await render(withFlag(true, tools()));
    await click('Save this batch as a template');
    expect(text()).toContain('Saved as a template');
    const saved = await loadTemplates(kv, 'a');
    expect(saved).toEqual([expect.objectContaining({ id: 'tpl-new', name: 'Saturday Sketching', source: 'coach', weekdays: [6], startTime: '10:00', minutes: 60, room: 'Studio 2' })]);
    await render(withFlag(true, <BatchTemplatePicker academy="a" kv={kv} onPick={() => undefined} />));
    expect(text()).toContain('Saturday Sketching');
  });
  it('a batch with no classes in the last 4 weeks saves nothing and says why', async () => {
    await render(withFlag(true, tools({ loadSessions: async () => [] })));
    await click('Save this batch as a template');
    expect(text()).toContain('no recent classes'); expect(store[templatesKey('a')]).toBeUndefined();
  });
  it('class list unreadable: saves nothing, shows a recoverable message', async () => {
    await render(withFlag(true, tools({ loadSessions: async () => { throw new Error('offline'); } })));
    await click('Save this batch as a template');
    expect(text()).toContain('Could not read'); expect(store[templatesKey('a')]).toBeUndefined();
  });
  it('pack starter: "Add Drawing starter" saves a pack template with no days chosen yet', async () => {
    await render(withFlag(true, tools()));
    await click('Add Drawing starter');
    expect(await loadTemplates(kv, 'a')).toEqual([expect.objectContaining({ id: 'pack-drawing', source: 'pack', weekdays: [], minutes: 45 })]);
  });
  it('20-template cap: the 21st save is refused with the engine message and the store is unchanged', async () => {
    const full = Array.from({ length: MAX_TEMPLATES }, (_, i) => ({ id: `t${i}`, name: `T${i}`, packCode: 'general', source: 'coach', weekdays: [1], startTime: '10:00', minutes: 60, room: '', programmeWeeks: null }));
    store[templatesKey('a')] = JSON.stringify(full);
    await render(withFlag(true, tools()));
    await click('Save this batch as a template');
    expect(text()).toContain('up to 20 templates'); expect(JSON.parse(store[templatesKey('a')])).toHaveLength(MAX_TEMPLATES);
  });
  it('unreadable store fails closed: nothing is overwritten', async () => {
    const broken = { ...kv, getItem: async () => { throw new Error('locked'); } };
    await render(withFlag(true, tools({ kv: broken })));
    await click('Save this batch as a template');
    expect(text()).toContain('Nothing was changed'); expect(store[templatesKey('a')]).toBeUndefined();
  });
  it('flag off: renders nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await render(withFlag(false, tools()));
    expect(el('Save this batch as a template')).toBeNull(); expect(text()).toBe('');
  });
});

describe('15.08 apply a template -> plan dates in RepeatClassesCard', () => {
  const tpl = (over: object = {}) => ({ id: 't1', name: 'Saturday Sketching', packCode: 'drawing', source: 'coach', weekdays: [6], startTime: '10:00', minutes: 60, room: 'Studio 2', programmeWeeks: null, ...over });
  const card = (save = vi.fn(async () => {})) => <RepeatClassesCard academy="a" timezone="Asia/Kolkata" batch="b1" batchName="Saturday Sketching" room="Studio 2" loadExisting={async () => []} loadHolidays={async () => []} save={save} newId={(() => { let n = 0; return () => `id${++n}`; })()}
    templateSlot={p => <BatchTemplateApplyList academy="a" kv={kv} disabled={p.disabled} onApply={p.onApply} />} />;
  it('picking a template fills days/times and previews the planned dates; nothing is created', async () => {
    store[templatesKey('a')] = JSON.stringify([tpl()]); const save = vi.fn(async () => {});
    await render(withFlag(true, card(save)));
    await click('Repeat a class weekly'); await type('Starting from', '2026-12-05');
    await click('Plan dates from Saturday Sketching');
    expect(text()).toContain('8 classes will be created'); expect(text()).toContain('2026-12-05 · 10:00 to 11:00');
    expect(el('Saturday')!.getAttribute('aria-pressed')).toBe('true'); expect((el('Start time') as HTMLInputElement).value).toBe('10:00'); expect((el('End time') as HTMLInputElement).value).toBe('11:00');
    expect(save).not.toHaveBeenCalled();
    await click('Create 8 classes'); expect(save).toHaveBeenCalledTimes(8);
  });
  it('programmeWeeks sets the length; a first Saturday after the start date is used', async () => {
    store[templatesKey('a')] = JSON.stringify([tpl({ programmeWeeks: 4 })]);
    await render(withFlag(true, card()));
    await click('Repeat a class weekly'); await type('Starting from', '2026-12-07'); // a Monday
    await click('Plan dates from Saturday Sketching');
    expect(text()).toContain('4 classes will be created'); expect(text()).toContain('2026-12-12 · 10:00 to 11:00');
  });
  it('a pack starter (no days yet) asks the coach to choose days and plans nothing', async () => {
    store[templatesKey('a')] = JSON.stringify([tpl({ weekdays: [], source: 'pack' })]);
    await render(withFlag(true, card()));
    await click('Repeat a class weekly'); await click('Plan dates from Saturday Sketching');
    expect(text()).toContain('Choose at least one day'); expect(text()).not.toContain('will be created');
  });
  it('dates already scheduled are skipped, as with the normal preview', async () => {
    store[templatesKey('a')] = JSON.stringify([tpl()]);
    await render(withFlag(true, <RepeatClassesCard academy="a" timezone="Asia/Kolkata" batch="b1" batchName="x" room="" loadHolidays={async () => []} save={async () => {}} newId={() => 'i'}
      loadExisting={async () => [{ batch_id: 'b1', starts_at: '2026-12-05T04:30:00Z' }]} templateSlot={p => <BatchTemplateApplyList academy="a" kv={kv} disabled={p.disabled} onApply={p.onApply} />} />));
    await click('Repeat a class weekly'); await type('Starting from', '2026-12-05'); await click('Plan dates from Saturday Sketching');
    expect(text()).toContain('7 classes will be created'); expect(text()).toContain('Skipped: 2026-12-05');
  });
  it('saved templates unreadable: says so calmly, offers no template buttons, and the card still works', async () => {
    const bad = { ...kv, getItem: async () => { throw new Error('store down'); } };
    await render(withFlag(true, <RepeatClassesCard academy="a" timezone="Asia/Kolkata" batch="b1" batchName="x" room="" loadExisting={async () => []} loadHolidays={async () => []} save={async () => {}} newId={() => 'i'}
      templateSlot={p => <BatchTemplateApplyList academy="a" kv={bad as never} disabled={p.disabled} onApply={p.onApply} />} />));
    await click('Repeat a class weekly');
    expect(text()).toContain('Could not read your saved templates'); expect(text()).not.toContain('Plan dates from');
    expect(el('Starting from')).not.toBeNull();
  });
  it('flag off or no templates: the card is exactly today\'s (no template list)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    store[templatesKey('a')] = JSON.stringify([tpl()]);
    await render(withFlag(false, card())); await click('Repeat a class weekly');
    expect(text()).not.toContain('Plan dates from');
    await render(<RepeatClassesCard academy="a" timezone="Asia/Kolkata" batch="b1" batchName="x" room="" loadExisting={async () => []} save={async () => {}} />);
    expect(text()).toContain('Repeat a class weekly');
  });
});
