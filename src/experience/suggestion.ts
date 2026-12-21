// FB18 B (D6): the "Suggested activity" never sits at the top of home as a card. Home shows it as a small pill; FB19 C11 moved it
// from the top corner to just below the next-class / "Add your class days" card; the batch / next-class view (lane D) calls this same helper to show it inside. Data only, no UI.
import type { ExperienceCard, Feed } from './types';

export const SUGGESTED_ACTIVITY_LABEL = 'Suggested activity';
export const suggestedActivity = (feed: Pick<Feed, 'sections'>): ExperienceCard | null => feed.sections.find(c => c.type === 'tryThis') ?? null;
export const withoutSuggestion = (sections: ExperienceCard[]): ExperienceCard[] => sections.filter(c => c.type !== 'tryThis');
