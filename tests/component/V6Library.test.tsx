// @vitest-environment happy-dom
// V6-SCR-31 Library: V6-ACT-12 to 18, V6-R-05. The place, size and colour comparison is testing/v6/library.spec.ts.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Library } from '../../src/v6/look/Library';
import { coach, mount, on, press, saved, shell, show, text } from './v6LookHarness';

// The page frame asks who is signed in (for the date on tab screens); these two screens have no tab bar date.
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { role: 'owner' } }) }));
vi.mock('../../src/auth/client', () => ({ supabase: null })); // the frame of every screen shows what waits to be sent
vi.mock('../../src/v6/look/saved', () => ({ useSaveState: () => 'saved' }));
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null }));
mount();

describe('Library', () => {
  it('opens on the avatars of the subject taught', async () => {
    await show(<Library />);
    for (const words of ['Library', 'Avatars', 'Themes', 'Colours', 'Fonts & tone', 'Illustrated, generic and never a likeness. Pick the one you like.', 'Neutral, beanie', 'The big picture on Today follows your subject.', 'Woman, hijab', 'Man, turban']) expect(text()).toContain(words);
    await press('Man, beard'); expect([on('Man, beard'), saved.at(-1)]).toEqual([true, { avatar: 'm2' }]);
  });
  it('says under the title whose set this is', async () => { await show(<Library />); expect(text()).toContain('Drawing · same set every time'); });
  it('themes and colours are those of the subject, and can be chosen', async () => {
    await show(<Library />, coach('phonetics', 'M'));
    await press('Themes');
    for (const words of ['Chosen by what you teach, not by who you are.', 'Fits: Reading and stories']) expect(text()).toContain(words);
    expect(text()).not.toContain('Studio Peach');
    await press('Story Corner'); expect(on('Story Corner')).toBe(true);
    await press('Colours');
    expect(text()).toContain('Five colour pairs for Phonetics. Contrast is checked for you.');
    await press('Aqua'); expect([on('Aqua'), saved.at(-1)?.palette]).toEqual([true, 'phonetics.aqua']);
  });
  it('fonts and tone show a sample of each and save the choice', async () => {
    await show(<Library />);
    await press('Fonts & tone');
    for (const words of ['Font style', 'The quick brown fox teaches drawing.', 'Tone', 'Hi Ananya 👋 · Little strokes. Big imagination.', 'Hello, Ananya · Teach drawing, with ease.', 'Welcome, Coach Ananya · Your drawing classes, organised.']) expect(text()).toContain(words);
    await press('Professional'); await press('Clean sans');
    expect([on('Professional'), on('Clean sans')]).toEqual([true, true]);
  });
  // QA-DEF-13450
  it.each([['hindi', 'Hindi', 'Hindi'], ['spoken_english', 'Spoken English', 'Spoken English'], ['martial_arts', 'Martial arts', 'martial arts']])('%s inside a sentence: a language keeps its capital', async (subject, subjectName, said) => {
    await show(<Library />, { ...coach('phonetics'), subject, subjectName }); await press('Fonts & tone');
    expect(text()).toContain(`The quick brown fox teaches ${said}.`); expect(text()).toContain(`Your ${said} classes, organised.`);
  });
  it('Back goes back', async () => { await show(<Library />); await press('Back'); expect(shell.back).toHaveBeenCalled(); });
  it('Profile goes to the coach’s page and Skip to Today (CHG-07, V6-R-65)', async () => { await show(<Library />); await press('Back to your profile'); await press('Skip to Today'); expect([shell.to.mock.calls, shell.tab.mock.calls]).toEqual([[['profprev']], [['today']]]); });
  it('a tap keeps the place on the screen (CHG-10)', async () => { await show(<Library />); await press('Themes'); const body = document.querySelector<HTMLElement>('[data-testid="v6-body"]')!; body.scrollTop = 120; await press('Ink Night'); expect(document.querySelector('[data-testid="v6-body"]')).toBe(body); expect(body.scrollTop).toBe(120); });
});
