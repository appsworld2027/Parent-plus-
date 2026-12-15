// V4+ lane sched, row 15.08: reusable batch templates. A template is the shape of a batch (weekdays, start time, class length,
// room, programme weeks, discipline) with no child or family data. Pack defaults give a starter; a coach's own batch can be saved
// as a template. Applying a template only PLANS dates (via repeat.ts); nothing is created. Device-only storage, fail-closed.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { applyTemplate, loadTemplates, MAX_TEMPLATES, packStarterTemplate, saveTemplate, templateFromBatch, type BatchTemplate } from '../../src/curriculum/batchTemplates';
import { ananya, batch, MWF, NOW, session, TZ, weekly } from './fixtures';

const kv = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } }; };
const a1 = ananya.batches.find(b => b.id === 'a1')!;
let n = 0; const newId = () => `id${++n}`;

describe('packStarterTemplate (pack defaults)', () => {
  it('drawing starter: named from the pack, starting class length (45, or 60 for physical packs), no weekdays chosen yet', () => {
    const t = packStarterTemplate(getPack('drawing'));
    expect(t).toMatchObject({ source: 'pack', packCode: 'drawing', weekdays: [], programmeWeeks: null });
    expect(t.name).toMatch(/drawing/i);
    expect(t.minutes).toBe(45); expect(packStarterTemplate(getPack('gymnastics')).minutes).toBe(60);
  });
  it('is the same every time and carries no learner data', () => {
    expect(packStarterTemplate(getPack('gymnastics'))).toEqual(packStarterTemplate(getPack('gymnastics')));
    expect(Object.keys(packStarterTemplate(getPack('phonetics'))).sort()).toEqual(['id', 'minutes', 'name', 'packCode', 'programmeWeeks', 'room', 'source', 'startTime', 'weekdays']);
  });
});

describe('templateFromBatch (save my batch as a template)', () => {
  it('reads weekdays, start time and length from the batch\'s own classes', () => {
    const t = templateFromBatch({ batch: a1, sessions: ananya.sessions, timezone: TZ, now: NOW, packCode: 'drawing', newId })!;
    expect(t.weekdays).toEqual(MWF); expect(t.startTime).toBe('16:00'); expect(t.minutes).toBe(60);
    expect(t).toMatchObject({ name: a1.name, source: 'coach', packCode: 'drawing' });
  });
  it('ignores cancelled classes and other batches', () => {
    const s = [...weekly('x1', [2], '10:00', 45), session('x1', '2026-12-16', '10:00', 45, 'cancelled'), ...weekly('y1', [4], '09:00', 30)];
    const t = templateFromBatch({ batch: batch('x1', 'Fictional X'), sessions: s, timezone: TZ, now: NOW, packCode: 'drawing', newId })!;
    expect(t.weekdays).toEqual([2]); expect(t.minutes).toBe(45);
  });
  it('a batch with no recent classes has nothing to copy → null', () => {
    expect(templateFromBatch({ batch: batch('z', 'Empty'), sessions: [], timezone: TZ, now: NOW, packCode: 'drawing', newId })).toBeNull();
  });
  it('uses the most common start time when it varies; ties go to the earlier time', () => {
    const s = [session('v', '2026-12-14', '16:00'), session('v', '2026-12-21', '16:00'), session('v', '2026-12-16', '17:00')];
    expect(templateFromBatch({ batch: batch('v', 'V'), sessions: s, timezone: TZ, now: NOW, packCode: 'drawing', newId })!.startTime).toBe('16:00');
  });
  it('a very long name is cut to 80 characters', () => {
    const t = templateFromBatch({ batch: batch('v', 'N'.repeat(200)), sessions: weekly('v', [1], '16:00'), timezone: TZ, now: NOW, packCode: 'drawing', newId })!;
    expect(t.name.length).toBe(80);
  });
});

describe('applyTemplate (plans only, nothing created)', () => {
  const t: BatchTemplate = { id: 't1', name: 'Weekend art', packCode: 'drawing', source: 'coach', weekdays: [1, 3], startTime: '16:00', minutes: 60, room: 'Studio 2', programmeWeeks: null };
  it('plans one class per weekday per week from the start date, with the template length and room', () => {
    const r = applyTemplate(t, { batchId: 'new1', startDate: '2026-12-14', weeks: 2, timezone: TZ, existing: [], newId });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items.map(i => i.date)).toEqual(['2026-12-14', '2026-12-16', '2026-12-21', '2026-12-23']);
    expect(r.items[0].draft).toMatchObject({ batch: 'new1', startTime: '16:00', endTime: '17:00', room: 'Studio 2' });
  });
  it('skips a day that is already scheduled and says why', () => {
    const r = applyTemplate(t, { batchId: 'b', startDate: '2026-12-14', weeks: 1, timezone: TZ, existing: [session('b', '2026-12-14', '16:00')], newId });
    expect(r.ok && r.skipped.map(s => s.reason)).toEqual(['already scheduled']);
  });
  it('a pack starter has no weekdays: asks the coach to choose days instead of planning nothing', () => {
    const r = applyTemplate(packStarterTemplate(getPack('drawing')), { batchId: 'b', startDate: '2026-12-14', weeks: 4, timezone: TZ, existing: [], newId });
    expect(r).toEqual({ ok: false, reason: 'Choose at least one day of the week for this template.' });
  });
  it('rejects a start date that is not a real date', () => {
    const r = applyTemplate(t, { batchId: 'b', startDate: '2026-02-31', weeks: 1, timezone: TZ, existing: [], newId });
    expect(r.ok).toBe(false);
  });
  it('a class that would end after midnight is refused', () => {
    const late = { ...t, startTime: '23:30', minutes: 60 };
    expect(applyTemplate(late, { batchId: 'b', startDate: '2026-12-14', weeks: 1, timezone: TZ, existing: [], newId }).ok).toBe(false);
  });
});

describe('device storage', () => {
  const t = (id: string): BatchTemplate => ({ id, name: `T ${id}`, packCode: 'drawing', source: 'coach', weekdays: [1], startTime: '16:00', minutes: 60, room: '', programmeWeeks: null });
  it('round-trips and keeps each academy separate', async () => {
    const s = kv();
    expect((await saveTemplate(s, 'acad1', t('a'))).ok).toBe(true);
    expect((await loadTemplates(s, 'acad1')).map(x => x.id)).toEqual(['a']);
    expect(await loadTemplates(s, 'acad2')).toEqual([]);
  });
  it('saving the same id replaces it; at most MAX_TEMPLATES are kept', async () => {
    const s = kv();
    for (let i = 0; i < MAX_TEMPLATES; i++) await saveTemplate(s, 'a', t(`t${i}`));
    expect((await saveTemplate(s, 'a', t('one-more'))).ok).toBe(false);
    expect((await saveTemplate(s, 'a', { ...t('t0'), name: 'Renamed' })).ok).toBe(true);
    const all = await loadTemplates(s, 'a'); expect(all).toHaveLength(MAX_TEMPLATES); expect(all.find(x => x.id === 't0')!.name).toBe('Renamed');
  });
  it('damaged text loads as none and is kept aside, never overwritten silently', async () => {
    const s = kv(); s.m.set('batchtemplates:v1:a', '{not json');
    expect(await loadTemplates(s, 'a')).toEqual([]);
    expect(s.m.get('batchtemplates:v1:a:damaged')).toBe('{not json');
  });
  it('drops an entry that is not a valid template (wrong types, a bad weekday)', async () => {
    const s = kv(); s.m.set('batchtemplates:v1:a', JSON.stringify([t('ok'), { ...t('bad'), weekdays: [9] }, { id: 5 }]));
    expect((await loadTemplates(s, 'a')).map(x => x.id)).toEqual(['ok']);
  });
  it('an unreadable store fails closed: save reports not ok and does not write', async () => {
    const s = { getItem: async () => { throw new Error('blocked'); }, setItem: async () => { throw new Error('should not write'); }, removeItem: async () => undefined };
    expect(await saveTemplate(s, 'a', t('x'))).toEqual({ ok: false, error: 'Could not read your saved templates. Nothing was changed.' });
  });
});
