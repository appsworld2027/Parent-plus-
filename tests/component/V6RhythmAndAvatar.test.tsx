// @vitest-environment happy-dom
// QA-DEF-14421: a week without a planned class has no count. QA-DEF-14461: every word of an avatar's spoken name comes from the library.
import { readFileSync } from 'node:fs';
import React from 'react';
import { expect, it, vi } from 'vitest';
import { RhythmCard } from '../../src/ui/v6/parts';
import { createLibrary } from '../../src/library';
import { mount, show, text } from './v6LookHarness';

vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
mount();
const FREE = Array.from({ length: 7 }, () => 'free' as const);

it('no "0 of 0 this week", neither seen nor read aloud; one planned class is counted', async () => {
  await show(<RhythmCard weeks={3} done={0} planned={0} days={FREE} />); expect(text()).toContain('3 weeks'); expect(document.body.innerHTML).not.toMatch(/0 of 0/);
  await show(<RhythmCard weeks={3} done={0} planned={1} days={FREE} />); expect(text()).toContain('0 of 1 this week');
});
it('the avatar is named by the library, no word of it in the drawing itself', () => {
  expect(createLibrary({ subject: 'drawing', subjectName: 'Drawing' }).text('look.avatar-named', { name: 'Woman, long hair' })).toBe('Woman, long hair avatar'); // what a screen reader gets is in testing/v6/parts.spec.ts
  expect(readFileSync('src/ui/v6/Avatar.tsx', 'utf8')).not.toMatch(/accessibilityLabel=\{`/);
});
