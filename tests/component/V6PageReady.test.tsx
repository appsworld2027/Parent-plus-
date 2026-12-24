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

it('Batches shows a class by the name parents read, as the public page does (QA-DEF-13578)', async () => {
  await show(page([sitting('Rooks'), sitting('Ages 6-8')]), coach('chess')); await press('Batches');
  expect(text()).toContain('Class group'); expect(text()).toContain('Ages 6-8'); expect(text()).not.toContain('Rooks');
});
