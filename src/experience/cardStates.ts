// QA M2 (G+1): loading, empty and error copy for every registered card type. Honest: no invented numbers or promises;
// an error never blames the coach and points to what still works. Pure data (no React).
import type { CardType } from './types';

export type CardStateKind = 'loading' | 'empty' | 'error';
export const CARD_STATES: Record<CardType, Record<CardStateKind, string>> = {
  welcomeBack: { loading: 'Getting your space ready…', empty: 'Nothing new since your last visit.', error: 'Your welcome could not load.' },
  celebration: { loading: 'Getting your first batch ready…', empty: 'Your setup summary appears after your first batch.', error: 'Your setup summary could not load.' },
  nextClass: { loading: 'Finding your next class…', empty: 'Add your class days to see your next plan', error: 'Your schedule will appear here shortly' },
  travel: { loading: 'Looking at the gaps between visits…', empty: 'Travel time appears once you have two visits in a day.', error: 'Travel time could not load.' },
  progress: { loading: 'Gathering shared progress…', empty: 'Progress appears after you share feedback.', error: 'Shared progress could not load.' },
  tryThis: { loading: "Choosing today's idea…", empty: 'No new idea today. Check back tomorrow.', error: "Today's idea could not load." },
  roadmap: { loading: 'Preparing your month…', empty: 'Your roadmap appears once a batch has class days.', error: 'Your roadmap could not load.' },
  addStudents: { loading: 'Checking your students…', empty: 'Add your students when you are ready.', error: 'Your students could not load.' },
  students: { loading: 'Checking your students…', empty: 'No students yet.', error: 'Your students could not load.' },
  page: { loading: 'Opening your page…', empty: 'Your page draft appears after your first batch.', error: 'Your page could not load.' },
  team: { loading: 'Checking your team…', empty: 'Your team appears once coaches join.', error: 'Your team could not load.' },
  glance: { loading: 'Counting your week…', empty: 'Your coaching numbers appear once you have class days.', error: 'Your coaching numbers could not load.' },
  insight: { loading: 'Looking at your schedule…', empty: 'Nothing to flag in your schedule this week.', error: 'Schedule notes could not load.' },
  identity: { loading: 'Preparing your shareables…', empty: 'Shareables appear after you publish your page.', error: 'Your shareables could not load.' },
  possibilities: { loading: 'Looking for ideas…', empty: 'Nothing to consider right now.', error: 'Ideas could not load.' },
  starter: { loading: 'Getting your space ready…', empty: 'Start with your first batch.', error: 'This step could not load.' },
};
// Which card shows a context source's failure (ctx.degraded names).
export const DEGRADED_CARD: Record<string, CardType> = { tryThis: 'tryThis', glance: 'glance', observations: 'insight' };
