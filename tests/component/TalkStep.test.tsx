// V7 S-05 v4 `talk` screen: title, question count, hint, Next, Skip, sample route. No Record button until voice exists (PROVISIONAL, lane P38).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { TalkStep } from '../../src/teachingpath/TeachingPathCard';
const noop = () => {};
const render = (step: number) => renderToStaticMarkup(<TalkStep step={step} answers={['', '', '', '']} busy={false} error="" onAnswer={noop} onStep={noop} onDraft={noop} onSample={noop} onBack={noop} />).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
describe('TalkStep', () => {
  it('TK-01 first question shows title, count, hint, Next question, Skip and the sample route', () => {
    const t = render(0); expect(t).toContain('Tell us how you teach'); expect(t).toContain('Question 1 of 4'); expect(t).toContain('Speak in English, Hindi or a mix'); expect(t).toContain('Next question'); expect(t).toContain('Skip'); expect(t).toContain('I would rather start from a sample');
  });
  it('TK-02 last question has no Next or Skip but keeps Previous and Draft my path', () => { const t = render(3); expect(t).toContain('Question 4 of 4'); expect(t).not.toContain('Next question'); expect(t).not.toContain('Skip'); expect(t).toContain('Previous question'); expect(t).toContain('Draft my path'); });
  it('TK-03 there is no voice button yet', () => { expect(render(0)).not.toMatch(/Record answer/); });
});
