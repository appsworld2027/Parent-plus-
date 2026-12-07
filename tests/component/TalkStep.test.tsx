// V7 S-05 v4 `talk` screen: title, question count, hint, Next, Skip, sample route. No Record button until voice exists (PROVISIONAL, lane P38).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { TalkStep } from '../../src/teachingpath/TeachingPathCard';
const noop = () => {};
const render = (step: number, answers = ['', '', '', '']) => renderToStaticMarkup(<TalkStep step={step} answers={answers} busy={false} error="" onAnswer={noop} onNext={noop} onSkip={noop} onPrev={noop} onDraft={noop} onSummaryDraft={noop} onSample={noop} onBack={noop} />).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
describe('TalkStep', () => {
  it('TK-01 first question shows title, count, hint, Next question, Skip and the sample route', () => {
    const t = render(0); expect(t).toContain('Tell us how you teach'); expect(t).toContain('Question 1 of 4'); expect(t).toContain('Speak in English, Hindi or a mix'); expect(t).toContain('Next question'); expect(t).toContain('Skip'); expect(t).toContain('I would rather start from a sample');
  });
  it('TK-02 the last question still has Next question and Skip (they lead to the summary)', () => { const t = render(3); expect(t).toContain('Question 4 of 4'); expect(t).toContain('Next question'); expect(t).toContain('Skip'); expect(t).toContain('Previous question'); });
  it('TK-04 summary shows the answered count, the draft note and the simulated-AI button', () => { const t = render(4, ['a', '', 'c', '']); expect(t).toContain('2 of 4 answered'); expect(t).toContain('The draft uses your words. Nothing is official until you approve it.'); expect(t).toContain('Create my draft path (simulated AI)'); expect(t).toContain('I would rather start from a sample'); });
  it('TK-05 the answer box is labelled "Your words (check and correct)"', () => { expect(renderToStaticMarkup(<TalkStep step={0} answers={['', '', '', '']} busy={false} error="" onAnswer={noop} onNext={noop} onSkip={noop} onPrev={noop} onDraft={noop} onSummaryDraft={noop} onSample={noop} onBack={noop} />)).toContain('Your words (check and correct)'); });
  it('TK-03 there is no voice button yet', () => { expect(render(0)).not.toMatch(/Record answer/); });
});
describe('TalkStep one-box option', () => {
  it('TK-06 offers a single "Describe how you teach" box on the question screens, not on the summary', () => {
    const h = (step: number) => renderToStaticMarkup(<TalkStep step={step} answers={['', '', '', '']} free="" onFree={() => {}} busy={false} error="" onAnswer={() => {}} onNext={() => {}} onSkip={() => {}} onPrev={() => {}} onDraft={() => {}} onSummaryDraft={() => {}} onSample={() => {}} onBack={() => {}} />);
    expect(h(0)).toContain('Describe how you teach'); expect(h(4)).not.toContain('Describe how you teach');
  });
});
