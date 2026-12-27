// @vitest-environment happy-dom
// V6.4 on Your week and Building your coaching space (CHG-03, 04), and the way from the sheet to saved classes (V6-R-54, 57, 59). Fictional data only.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn() }));
import { BuildScreen } from '../../src/v6/week/BuildScreen';
import { ReviewScreen } from '../../src/v6/week/ReviewScreen';
import { existingWeek } from '../../src/v6/week/existing';
import { arrive, recordWays } from '../../src/v6/week/arrive';
import { saveWeek, type SaveDeps } from '../../src/v6/week/save';
import type { Sitting } from '../../src/v6/week/week';
import { mount, press, shell, show, text } from './v6LookHarness';
mount();
const sit = (day: Sitting['day'], start: string, end: string, name: string, way?: Sitting['way']): Sitting => ({ day, start, end, name, ...(way ? { way } : {}) }), none = () => undefined;

it('Your week: a class at the same time as another says so under it, on the days they share (CHG-03)', async () => {
  await show(<ReviewScreen week={[sit('Mon', '16:00', '17:00', 'Beginners'), sit('Wed', '16:00', '17:00', 'Beginners'), sit('Mon', '16:30', '17:30', 'Clay'), sit('Fri', '16:00', '17:00', 'Dance')]} onRemove={none} onAdd={none} onConfirm={none} />);
  expect(text()).toContain('Same time as Clay on Mon'); expect(text()).toContain('Same time as Beginners on Mon'); expect(text().match(/Same time as/g)).toHaveLength(2);
});
it('Your week after Back on Building: what was made or is being made is shown in the week without Remove, a class beside it still has one (F1)', async () => {
  const mon = (name: string, at: string) => sit('Mon', at, at.replace(':00', ':50'), name);
  await show(<ReviewScreen week={[mon('Pottery', '10:00')]} there={[mon('Art', '16:00')]} making={[mon('Clay', '17:00')]} onRemove={none} onAdd={none} onConfirm={none} />);
  expect(text()).toContain('Already in your week'); expect(text()).toContain('Being saved'); expect([...document.querySelectorAll('[role=button],button')].map(b => b.getAttribute('aria-label')).filter(l => l?.startsWith('Remove'))).toEqual(['Remove Pottery']);
});
it('Your week: a class with some weeks made says that it is not finished yet, has no Remove, and Confirm finishes it', async () => {
  await show(<ReviewScreen week={[]} unfinished={[sit('Mon', '16:00', '17:00', 'Art')]} onRemove={none} onAdd={none} onConfirm={none} />);
  expect(text()).toContain('Not finished yet'); expect(text()).not.toContain('Remove'); expect(text()).not.toContain('Already in your week'); const confirm = [...document.querySelectorAll('[role=button],button')].find(b => b.getAttribute('aria-label') === 'Confirm my week' || b.textContent === 'Confirm my week')!; expect(confirm.getAttribute('aria-disabled')).not.toBe('true'); expect(confirm.hasAttribute('disabled')).toBe(false);
});
describe('Building your coaching space', () => {
  it('has a Back to the classes, a small line above the title and one heading (CHG-04)', async () => {
    await show(<BuildScreen jobs={{ week: () => new Promise(none), plan: async () => true }} onReady={none} onLater={none} />); await press('Back to your classes'); expect(shell.back).toHaveBeenCalledTimes(1);
    expect(text().indexOf('One moment, Ananya.')).toBeLessThan(text().indexOf('Building your coaching space')); expect([...document.querySelectorAll('[role=heading],h1')].map(e => e.textContent)).toEqual(['Building your coaching space']);
  });
});
describe('what the coach teaches already', () => {
  it('is read from the next two weeks: weekday, start, end and name, without cancelled classes and other people’s', async () => {
    const now = new Date('2026-12-25T06:00:00Z'), s = (batch_id: string, starts_at: string, ends_at: string, status = 'scheduled') => ({ id: starts_at, batch_id, starts_at, ends_at, status });
    const week = await existingWeek({ batches: async () => [{ id: 'a', name: 'Beginners', archived_at: null }, { id: 'z', name: 'Old', archived_at: '2026-01-01' }], sessionsFrom: async () => [s('a', '2026-12-28T10:30:00Z', '2026-12-28T11:30:00Z'), s('a', '2027-01-04T10:30:00Z', '2027-01-04T11:30:00Z'), s('a', '2026-12-30T10:30:00Z', '2026-12-30T12:00:00Z', 'cancelled'), s('a', '2026-12-29T17:30:00Z', '2026-12-29T19:00:00Z'), s('z', '2026-12-28T10:30:00Z', '2026-12-28T11:30:00Z'), s('a', '2027-02-05T10:30:00Z', '2027-02-05T11:30:00Z')] }, now, 'Asia/Kolkata');
    expect(week).toEqual([sit('Mon', '16:00', '17:00', 'Beginners'), sit('Tue', '23:00', '23:59', 'Beginners')]);
  });
});
describe('Save my classes', () => {
  const found = [sit('Mon', '16:00', '17:00', 'Beginners'), sit('Wed', '16:00', '17:00', 'Beginners')];
  it('the first week goes straight to Building; a week with classes already goes to Your week; nothing new goes nowhere', () => {
    expect(arrive({ week: [], real: [], found, way: 'voice' })).toEqual({ next: 'build', week: found.map(s => ({ ...s, way: 'voice' })) });
    expect(arrive({ week: [sit('Tue', '16:00', '17:00', 'Clay', 'manual')], real: [], found, way: 'text' }).next).toBe('b_review'); expect(arrive({ week: [], real: [sit('Mon', '16:00', '17:00', 'beginners')], found, way: 'photo' })).toEqual({ next: 'b_review', week: [{ ...found[1], way: 'photo' }] });
    expect(arrive({ week: [], real: found, found, way: 'photo' })).toEqual({ next: null, week: [] }); expect(arrive({ week: [], real: null, found, way: 'photo' }).next).toBe('b_review'); // the classes could not be read: the coach looks first
  });
  it('after the save each way is told once, with only the classes that were made, and by hand is told too (V6-R-57)', async () => {
    const setup = vi.fn(async () => undefined), came = vi.fn(); await recordWays({ user: 'u', academy: 'a', created: [{ batch: 'b1', day: 0, start: '16:00', way: 'voice' }, { batch: 'b1', day: 2, start: '16:00', way: 'voice' }, { batch: 'b2', day: 4, start: '09:00', way: 'manual' }] }, { setup, came });
    expect(setup.mock.calls).toEqual([[{ user: 'u', academy: 'a', way: 'voice', items: [{ batch: 'b1', day: 0, start: '16:00' }, { batch: 'b1', day: 2, start: '16:00' }] }], [{ user: 'u', academy: 'a', way: 'manual', items: [{ batch: 'b2', day: 4, start: '09:00' }] }]]); expect(came).toHaveBeenCalledExactlyOnceWith('voice');
  });
  it('an old class confirmed again by voice: no record is sent (review of 717d795fa)', async () => {
    const batches: { id: string; name: string; archived_at: null }[] = [], classes: { id: string; batch_id: string; starts_at: string }[] = [], setup = vi.fn(async () => undefined), came = vi.fn();
    const deps: SaveDeps = { now: () => new Date('2026-12-23T04:30:00Z'), batches: async () => batches, sessionsFrom: async () => [...classes], holidays: async () => [], saveBatch: async (id, name) => { batches.push({ id, name, archived_at: null }); }, saveClass: async d => { classes.push({ id: d.id, batch_id: d.batch, starts_at: new Date(`${d.startDate}T${d.startTime}:00+05:30`).toISOString() }); } };
    const confirm = async (way: 'manual' | 'voice', ...more: Sitting[]) => recordWays({ user: 'u', academy: 'a', created: (await saveWeek('a', 'Asia/Kolkata', [sit('Mon', '16:00', '17:00', 'Art', way), ...more], deps)).created }, { setup, came });
    await confirm('manual'); expect(setup).toHaveBeenCalledTimes(1); await confirm('voice'); expect(setup).toHaveBeenCalledTimes(1); expect(came).toHaveBeenCalledExactlyOnceWith('manual');
    await confirm('voice', sit('Fri', '16:00', '17:00', 'Art', 'voice')); expect(setup).toHaveBeenLastCalledWith({ user: 'u', academy: 'a', way: 'voice', items: [{ batch: batches[0].id, day: 4, start: '16:00' }] });
  });
  it('nothing made: no record at all; and a failure there reaches nobody', async () => {
    const setup = vi.fn(async () => { throw new Error('offline'); }), came = vi.fn(); await recordWays({ user: 'u', academy: 'a', created: [] }, { setup, came }); await recordWays({ user: 'u', academy: 'a' }, { setup, came }); expect(setup).not.toHaveBeenCalled(); expect(came).not.toHaveBeenCalled();
    await expect(recordWays({ user: 'u', academy: 'a', created: [{ batch: 'b1', day: 0, start: '16:00', way: 'text' }] }, { setup, came })).resolves.toBeUndefined();
  });
  it('classes begun by an earlier save have a record of their own: the server leaves out what is an hour older than the rest (QA-DEF-14995)', async () => {
    const setup = vi.fn(async (_: { items: readonly { batch: string }[] }) => undefined), came = vi.fn(); await recordWays({ user: 'u', academy: 'a', created: [{ batch: 'b1', day: 0, start: '16:00', way: 'voice', late: true }, { batch: 'b2', day: 2, start: '16:00', way: 'voice' }] }, { setup: setup as never, came }); expect(setup.mock.calls.map(c => c[0].items)).toEqual([[{ batch: 'b2', day: 2, start: '16:00' }], [{ batch: 'b1', day: 0, start: '16:00' }]]);
  });
});
