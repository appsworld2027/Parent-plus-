// V4+ W4 lane L12: view model for the growth teaser card (requirement 3.10; prototype card "Something to consider" with
// "Ideas to explore at your own pace"). Pure: formats the card the experience registry built; the eligibility rule
// (3 days of use or 3+ opened cards, below class work) stays in src/experience/registry.ts (lane L1) and is not repeated.
import type { ApprovedAction, ExperienceCard } from '../experience';

export const TEASER_LINE = 'Ideas to explore at your own pace';
export type PossibilitiesTeaserView = { title: string; body: string; label: string; action: ApprovedAction; notNow: string };

export function possibilitiesTeaserView(card: ExperienceCard): PossibilitiesTeaserView {
  const body = card.description ?? TEASER_LINE;
  return { title: card.title, body, label: `${card.title}: ${body}`, action: card.action ?? { type: 'open:possibilities' }, notNow: 'Not now' };
}
