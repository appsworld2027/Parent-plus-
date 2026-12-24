// @vitest-environment happy-dom
// V6-SCR-08: one class is "1 batch", never "1 batches" (P280).
import React from 'react';
import { expect, it, vi } from 'vitest';
import { PageReadyScreen } from '../../src/v6/week/PageReadyScreen';
import type { Sitting } from '../../src/v6/week/week';
import { loadPack, type ExpertisePack } from '../../src/curriculum';
import { coach, mount, press, show, text } from './v6LookHarness';

vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
const course = vi.hoisted(() => ({ pack: null as unknown }));
vi.mock('../../src/v6/classes/lesson', async real => ({ ...(await real<Record<string, unknown>>()), useCourse: () => ({ pack: course.pack }) }));
mount();

const none = () => undefined;
const sitting = (name: string): Sitting => ({ name, day: 'Mon', start: '16:00', end: '17:00' } as Sitting);
const page = (week: Sitting[]) => <PageReadyScreen coachName="Coach Ananya" week={week} facts={{ area: '', age_group: '' }} onContinue={none} onSkip={none} onCard={none} onWhatsApp={none} onLibrary={none} />;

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

it('FAQ: a fact the coach has not given makes room for the course’s own question; what is known stays the coach’s; no course, no change', async () => {
  const chess = await loadPack('chess'), ask = 'The coach will answer this one directly.', count = () => text().split(ask).length - 1;
  course.pack = chess; await show(page([sitting('Beginners')]), coach('chess')); await press('FAQ');
  expect(text()).toContain('What are the timings?'); expect(text()).not.toContain('Where are the classes?'); expect(text()).not.toContain('What age is it for?');
  for (const q of chess.parentQuestions!.slice(0, 2)) { expect(text()).toContain(q.title); expect(text()).toContain(`From the Chess course: ${q.text}`); } expect(text()).toContain('Can we try a class?'); expect(count()).toBe(1);
  course.pack = null; await show(page([sitting('Beginners')]), coach('chess')); expect(text()).toContain('Where are the classes?'); expect(count()).toBe(3);
});
