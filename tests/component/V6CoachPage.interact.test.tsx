// @vitest-environment happy-dom
// V6.5, V6-R-68: the one page of a coach, drawn for set-up, Your page and the parent. CHG-21, CHG-24, CHG-25. Fictional data only.
import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPack } from '../../src/curriculum';
import { CoachPage } from '../../src/v6/parent/CoachPage';
import { assemble, draftPage, pageFromWeek, pageRows, type ParentPage } from '../../src/v6/parent/page';
import type { Sitting } from '../../src/v6/week/week';
import { coach, mount, press, show, text } from './v6LookHarness';

vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
const course = vi.hoisted(() => ({ pack: null as unknown }));
vi.mock('../../src/v6/classes/lesson', async real => ({ ...(await real<Record<string, unknown>>()), useCourse: () => ({ pack: course.pack }) }));
mount();

const at = (name: string, day: Sitting['day'], start = '16:00') => ({ name, day, start, end: '17:00' }) as Sitting;
const setUp = (week: Sitting[], facts = {}) => pageFromWeek({ week, facts, coach: coach('drawing'), address: 'app.example.test/c/…' });
const chosen = () => document.querySelector('[aria-pressed=true]')?.textContent;
const wait = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });
beforeEach(() => { course.pack = null; });
afterEach(() => { vi.useRealTimers(); });

describe('the rows of a page', () => {
  it('one per name and time, with its days in week order', () => {
    expect(pageRows(setUp([at('Beginners', 'Wed'), at('Beginners', 'Mon'), at('Beginners', 'Mon', '18:30'), at('Advanced', 'Sat')])).map(r => [r.name, r.time, r.days])).toEqual([['Beginners', '16:00', ['Mon', 'Wed']], ['Advanced', '16:00', ['Sat']], ['Beginners', '18:30', ['Mon']]]);
  });
  it('classes with a hidden name stay classes of their own (QA-DEF-13546)', () => {
    expect(pageRows(setUp([at('Rooks', 'Mon'), at('Queens', 'Mon'), at('Queens', 'Wed')])).map(r => [r.name, r.days])).toEqual([['Class group', ['Mon']], ['Class group', ['Mon', 'Wed']]]);
    const timing = (group?: number) => ({ label: 'Class group', day: 'Mon', time: '16:00', minutes: 60, seats: null, ...(group && { group }) }), read = (timings: object[]) => pageRows(assemble({ ...draftPage({ activity: 'x', about: '', age_group: '', area: '', price_note: '' }, {}, 'Ananya'), timings } as never, null, { ref: null, address: '', answers: null }));
    expect(read([timing(1), timing(2), timing(3)])).toHaveLength(3); expect(read([timing(), timing()])).toHaveLength(1); // an older server does not say which class
  });
  it('a page made in set-up can send and count nothing (V6-R-69)', () => { expect(setUp([at('Beginners', 'Mon')]).ref).toBeNull(); });
});

describe('the page', () => {
  const draw = (page: ParentPage, props: Partial<React.ComponentProps<typeof CoachPage>> = {}, who = coach('drawing')) => show(<CoachPage page={page} scrolls="all" {...props} />, who);
  it('About: the programme, what a child gains, and only the facts that are known', async () => {
    await draw(setUp([at('Beginners', 'Mon')], { age_group: '5 to 7', area: 'Indiranagar, Bengaluru' }));
    for (const w of ['About the programme', 'Colour sense', '5 to 7', 'Indiranagar', '1 batch', 'Weekly']) expect(text()).toContain(w); expect(text()).not.toContain('Bengaluru');
    await draw(setUp([])); for (const w of ['Age group', 'batch', 'Weekly', '📍']) expect(text()).not.toContain(w);
  });
  it('Batches: days and time, never an age nobody gave (OPEN-1)', async () => {
    await draw(setUp([at('Beginners', 'Mon'), at('Beginners', 'Wed'), at('Advanced', 'Sat', '18:30')], { age_group: '5 to 7' })); await press('Batches');
    for (const w of ['Beginners', 'Mon · Wed · 4 PM', 'Advanced', 'Sat · 6:30 PM']) expect(text()).toContain(w); expect(text()).not.toMatch(/5 to 7|[Aa]ges/);
  });
  it('Programme: the course’s own month, else the coach answers', async () => {
    await draw(setUp([])); await press('Programme'); expect(text()).toContain('The coach will answer this one directly.');
    course.pack = await loadPack('chess'); await draw(setUp([]), {}, coach('chess')); await press('Programme'); expect(text()).toContain('My first chess month'); expect(text()).toContain('Week 4');
  });
  it('FAQ: answers from the coach’s own facts; a trial is theirs to answer', async () => {
    await draw(setUp([at('Beginners', 'Mon')], { area: 'Indiranagar' })); await press('FAQ');
    for (const w of ['Classes run Mon at 4 PM.', 'Classes are at Indiranagar.', 'Can we try a class?', 'The coach will answer this one directly.']) expect(text()).toContain(w);
  });
  it('the coach’s own view has the address bar; a visitor’s browser already has one (V6-FIX-07)', async () => {
    await draw(setUp([])); expect(text()).toContain('app.example.test/c/…');
    await draw({ ...setUp([]), ref: { kind: 'slug', ref: 'ananya-drawing' }, address: 'app.example.test/c/ananya-drawing' }); expect(text()).not.toContain('app.example.test');
  });
  it('tabs wait for a tap; `foot` stands under the page', async () => {
    vi.useFakeTimers(); await draw(setUp([]), { foot: <>Foot</> }); await wait(10_000); expect(chosen()).toBe('About'); expect(text()).toContain('Foot');
  });
  it('turning: the tabs turn by themselves until the coach touches the page, then stay (CHG-24)', async () => {
    vi.useFakeTimers(); await draw(setUp([]), { scrolls: 'panel', turning: true }); expect(chosen()).toBe('About'); await wait(3000); expect(chosen()).toBe('Programme'); await wait(3000); expect(chosen()).toBe('Batches');
    await act(async () => { document.querySelector('[data-testid=v6-page-panel]')!.dispatchEvent(new Event('pointerdown', { bubbles: true })); }); await wait(10_000); expect(chosen()).toBe('Batches');
  });
  it('choosing a tab holds it too', async () => { vi.useFakeTimers(); await draw(setUp([]), { scrolls: 'panel', turning: true }); await press('FAQ'); await wait(10_000); expect(chosen()).toBe('FAQ'); });
});
