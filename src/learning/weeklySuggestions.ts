// Weekly parent communication plan (W4; requirement 14.06). Suggestions only, as drafts: each update is written and
// approved per child and sent in the app (prototype 'feedback' screen: Mon welcome note for new families, Wed what we
// explored, Fri one observation per child). Pure; honest copy: no numbers, no demand claims (curriculum text guard).
import { textGuardError, type ExpertisePack } from '../curriculum';
import { copyClaimError } from '../possibilities';
import { checkPublicText } from '../coachpage';
import type { MonthRoadmap } from '../teaching';

export type WeeklySuggestion = { day: 'Mon' | 'Wed' | 'Fri'; kind: 'welcome' | 'explored' | 'observation'; text: string;
  status: 'draft'; channel: 'in_app'; approvalPerChild: true };
// roster: the coach's learners' names; a theme that names a child, or has contact details or a claim, is not used.
export type WeeklyInput = { weekStart: string; pack: ExpertisePack; roadmap?: MonthRoadmap | null; newFamilies: boolean; hasChildren: boolean; roster: string[] };

// A spelled-out number is a count we cannot check either (P126 M1); digits of any script and demand claims come from the
// shared L6 rule copyClaimError (src/possibilities). Applied to the variable part (the theme); our fixed copy is reviewed.
const NUMBER_WORD = /(^|[^\p{L}])(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|crore|dozens?|couple)(?=$|[^\p{L}])/iu;
const ok = (t: string, roster: string[]) => !!t.trim() && t.length <= 80 && !NUMBER_WORD.test(t.normalize('NFKC')) && copyClaimError(t.normalize('NFKC'), []) === null
  && textGuardError(t) === null && checkPublicText(t, roster) === null; // shared public-text validator (src/coachpage, #450)

export function weeklySuggestions(input: WeeklyInput): WeeklySuggestion[] {
  const start = /^\d{4}-\d{2}-\d{2}$/.test(input.weekStart) ? Date.parse(`${input.weekStart}T00:00:00Z`) : NaN;
  if (Number.isNaN(start) || ((start / 86_400_000) % 7 + 7) % 7 !== 4) throw new Error('Choose the Monday of the week.'); // 1970-01-01 was a Thursday
  if (!Array.isArray(input.roster)) throw new Error('The roster is required to check the theme for children\'s names.'); // QA #477 MEDIUM: fail closed
  if (!input.hasChildren) return [];
  const end = start + 7 * 86_400_000;
  const week = input.roadmap?.weeks.find(w => w.sessions.some(s => { const t = Date.parse(`${s.date}T00:00:00Z`); return t >= start && t < end; }));
  const theme = week && ok(week.theme, input.roster) ? week.theme.trim() : ok(input.pack.copy.monthTheme, input.roster) ? input.pack.copy.monthTheme : null;
  const draft = (day: WeeklySuggestion['day'], kind: WeeklySuggestion['kind'], text: string): WeeklySuggestion => ({ day, kind, text, status: 'draft', channel: 'in_app', approvalPerChild: true });
  const out: WeeklySuggestion[] = [];
  if (input.newFamilies) out.push(draft('Mon', 'welcome', 'Welcome note for new families'));
  if (theme) out.push(draft('Wed', 'explored', `What we explored: ${theme}`));
  out.push(draft('Fri', 'observation', 'One observation per child'));
  return out;
}
