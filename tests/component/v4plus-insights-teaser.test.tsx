// @vitest-environment happy-dom
// V4+ W4 lane L12: growth teaser card (requirement 3.10). The rule (3 days of use or 3+ opened cards, below class work,
// "Something to consider") stays in the experience registry (lane L1); this is the card view and its pure view model,
// fed by the real registry definition. Optional, honest: no number, demand or income claim.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildContext, CARD_REGISTRY, type ApprovedAction, type CardType, type ContextInput, type ExperienceCard } from '../../src/experience';
import { V4_THEME } from '../../src/identity';
import { possibilitiesTeaserView } from '../../src/insights/teaser';
import { PossibilitiesTeaserCard } from '../../src/insights/ui';
import { derivePersona } from '../../src/persona';
import { copyClaimError } from '../../src/possibilities';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0,
  behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 3 }, operational: [], page: 'draft', ...over,
});
const def = CARD_REGISTRY.find(d => d.type === 'possibilities')!;
const card = def.build(buildContext(input())) as ExperienceCard;
const html = (c: ExperienceCard = card) => renderToStaticMarkup(<PossibilitiesTeaserCard card={c} theme={V4_THEME} onAction={() => {}} onDismiss={() => {}} />);
const text = (m: string) => m.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('growth teaser card (3.10)', () => {
  it('view model: "Something to consider", the prototype line, opens possibilities, "Not now"', () => {
    expect(possibilitiesTeaserView(card)).toEqual({
      title: 'Something to consider', body: 'Ideas to explore at your own pace', label: 'Something to consider: Ideas to explore at your own pace',
      action: { type: 'open:possibilities' }, notNow: 'Not now',
    });
  });
  it('a description from the registry wins over the default line', () => {
    expect(possibilitiesTeaserView({ ...card, description: 'Fictional line' }).body).toBe('Fictional line');
  });
  it('renders the title and line; tap opens possibilities; "Not now" dismisses this card type', async () => {
    expect(text(html())).toContain('Something to consider Ideas to explore at your own pace');
    const actions: ApprovedAction[] = [], dismissed: CardType[] = [];
    const host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host);
    await act(async () => { root.render(<PossibilitiesTeaserCard card={card} theme={V4_THEME} onAction={a => actions.push(a)} onDismiss={t => dismissed.push(t)} />); });
    await act(async () => { (host.querySelector('[aria-label="Something to consider: Ideas to explore at your own pace"]') as HTMLElement).click(); });
    await act(async () => { (host.querySelector('[aria-label="Not now"]') as HTMLElement).click(); });
    expect(actions).toEqual([{ type: 'open:possibilities' }]);
    expect(dismissed).toEqual(['possibilities']);
    await act(async () => { root.unmount(); });
  });
  it('without onDismiss there is no "Not now" button', () => {
    expect(renderToStaticMarkup(<PossibilitiesTeaserCard card={card} theme={V4_THEME} onAction={() => {}} />)).not.toContain('Not now');
  });
  it('honest copy: no number, count of people, demand or income claim', () => {
    expect(copyClaimError(text(html()), [])).toBeNull();
    expect(text(html())).not.toMatch(/₹|income|earn|demand|parents (want|are looking)/i);
  });
  it('both buttons are labelled and at least 44 px', () => {
    const h = html();
    for (const label of ['Something to consider: Ideas to explore at your own pace', 'Not now']) {
      expect(h).toMatch(new RegExp(`aria-label="${label}"[^>]*min-height:44px`));
    }
  });
  it('the rule itself is unchanged and stays in the registry: not eligible before 3 days or 3 opened cards', () => {
    expect(def.eligible(buildContext(input({ behaviour: { opened: [], dismissed: [], ideas: [] } })))).toBe(false);
    expect(def.eligible(buildContext(input()))).toBe(true);
  });
});
