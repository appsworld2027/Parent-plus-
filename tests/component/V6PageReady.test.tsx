// @vitest-environment happy-dom
// V6-SCR-08: one class is "1 batch", never "1 batches" (P280).
import React, { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { PageReadyScreen } from '../../src/v6/week/PageReadyScreen';
import type { Sitting } from '../../src/v6/week/week';
import { pageFromWeek } from '../../src/v6/parent/page';
import { loadPack, type ExpertisePack } from '../../src/curriculum';
import { button, coach, mount, press, show, text } from './v6LookHarness';

vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
const course = vi.hoisted(() => ({ pack: null as unknown }));
vi.mock('../../src/v6/classes/lesson', async real => ({ ...(await real<Record<string, unknown>>()), useCourse: () => ({ pack: course.pack }) }));
mount();

const none = () => undefined, on = { done: vi.fn(), edit: vi.fn(), back: vi.fn() };
const sitting = (name: string): Sitting => ({ name, day: 'Mon', start: '16:00', end: '17:00' } as Sitting);
const page = (week: Sitting[], code?: string, who = coach('drawing')) => <PageReadyScreen coachName="Coach Ananya" page={pageFromWeek({ week, facts: { area: '', age_group: '' }, coach: who, address: 'example.test/c/…' })} code={code} onDone={on.done} onEdit={on.edit} onBack={on.back} onCard={none} onWhatsApp={none} />;

it('one batch and two batches', async () => {
  await show(page([sitting('Beginners')]));
  expect(text()).toContain('1 batch'); expect(text()).not.toContain('1 batches');
  await show(page([sitting('Beginners'), sitting('Advanced')]));
  expect(text()).toContain('2 batches');
});

it('Programme shows the course’s own month, and says the coach answers when no month fits', async () => {
  const chess = await loadPack('chess'), ask = 'The coach will answer this one directly.';
  course.pack = chess;
  await show(page([sitting('Beginners')]), coach('chess')); await press('Programme');
  expect(text()).toContain('My first chess month'); expect(text()).not.toContain(ask);
  course.pack = { ...chess, roadmaps: [], sessionTemplates: [] } satisfies ExpertisePack;
  await show(page([sitting('Beginners')]), coach('chess'));
  expect(text()).toContain(ask); expect(text()).not.toContain('My first chess month');
});

it('Batches shows a class by the name parents read, as the public page does (QA-DEF-13578)', async () => {
  await show(page([sitting('Rooks'), sitting('Ages 6-8')]), coach('chess')); await press('Batches');
  expect(text()).toContain('Class group'); expect(text()).toContain('Ages 6-8'); expect(text()).not.toContain('Rooks');
});

describe('V6.4', () => {
  it('Edit my profile look opens Make it yours, Looks good goes to Today, and the old card and buttons are gone (CHG-09, 18)', async () => {
    await show(page([sitting('Beginners')])); expect(text()).not.toMatch(/Edit with the full library|Looks good, continue|Studio Peach/); await press('Edit my profile look'); expect(on.edit).toHaveBeenCalledTimes(1); await press('Looks good'); await press('Skip to Today'); expect(on.done).toHaveBeenCalledTimes(2);
  });
  const all = () => document.body.textContent ?? '', find = (name: string) => [...document.querySelectorAll<HTMLElement>('[role=dialog] [role=button]')].find(e => (e.getAttribute('aria-label') ?? e.textContent) === name)!, tap = (name: string) => act(async () => { find(name).click(); });
  const ask = async (words: string) => { const box = document.querySelector<HTMLInputElement>('[role=dialog] input')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, words); box.dispatchEvent(new Event('input', { bubbles: true })); }); await tap('Ask'); };
  it('Help opens a window with four groups of three questions, answered in place (CHG-08)', async () => {
    await show(page([sitting('Beginners')])); await press('Help'); expect(document.querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Help'); expect(all()).toContain('Questions about this screen');
    for (const group of ['Profile', 'WhatsApp', 'QR code', 'Set up']) { await tap(group); expect(find(group).getAttribute('aria-pressed')).toBe('true'); expect(document.querySelectorAll('[role=dialog] [aria-expanded]')).toHaveLength(3); }
    await tap('Where do enquiries from parents go?'); expect(all()).toContain('Open the menu on Today and choose Enquiries.'); await tap('Where do enquiries from parents go?'); expect(all()).not.toContain('Open the menu on Today and choose Enquiries.');
  });
  it('a question gets the answer of the library; one it does not know is never made up (V6-R-64)', async () => {
    await show(page([sitting('Beginners')])); await press('Help'); const said = () => document.querySelector('[role=dialog] [role=status]')!.textContent; await tap('Ask'); expect(said()).toBe('');
    await ask('how do I use the QR'); expect(said()).toContain('How do I use it?'); expect(said()).toContain('Tap the QR card on this screen'); await ask('what will the weather be'); expect(said()).toContain('No answer for that yet'); expect(said()).toContain('Try one of the questions below.');
  });
  it('closes with Back and with the cross, and opens empty again', async () => { await show(page([sitting('Beginners')])); for (const name of ['Back', 'Close help']) { await press('Help'); expect(document.querySelector<HTMLInputElement>('[role=dialog] input')!.value).toBe(''); await ask('qr'); await tap(name); expect(document.querySelector('[role=dialog]')).toBeNull(); } expect(button('Help')).toBeTruthy(); });
});
describe('V6.5', () => {
  it('its own title, with Back, Help and Skip at the top; no "Skip to Today" under the buttons (CHG-23)', async () => {
    await show(page([sitting('Beginners')])); expect(text()).toContain('Your page is ready'); expect(text()).toContain('How parents will see you'); expect(text()).not.toMatch(/coaching page is ready|It grows with/); expect(text()).not.toContain('Skip to Today');
    expect(document.querySelectorAll('[aria-label="Skip to Today"]')).toHaveLength(1); expect(button('Skip to Today').textContent).toBe('Skip'); on.back.mockClear(); await press('Back'); expect(on.back).toHaveBeenCalledTimes(1);
  });
  it('a draft shows V6’s picture of a code; a page that is open shows its real code (QA-DEF-13449)', async () => {
    await show(page([sitting('Beginners')])); expect(document.querySelector('[data-testid=v6-code]')).toBeNull(); expect(document.querySelector('[aria-label="QR code"]')).toBeTruthy();
    await show(page([sitting('Beginners')], '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path d="M0 0h1v1z"/></svg>')); expect(document.querySelector('[data-testid=v6-code]')).toBeTruthy(); expect(document.querySelector('[aria-label="QR code"]')).toBeNull();
  });
});
