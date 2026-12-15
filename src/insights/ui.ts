// Insights module: public UI entry (React screens). Kept apart from index.ts so engines and node tests stay React-free.
export { CoachingOverview } from './CoachingOverview';
export type { CoachingOverviewProps } from './CoachingOverview';
export type { OverviewInput, OverviewModel } from './overview';
export { PossibilitiesTeaserCard } from './PossibilitiesTeaserCard';
export { possibilitiesTeaserView, TEASER_LINE } from './teaser';
export type { PossibilitiesTeaserView } from './teaser';
