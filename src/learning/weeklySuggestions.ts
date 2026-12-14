// Weekly parent communication plan (W4; requirement 14.06). Suggestions only, as drafts: each update is written and
// approved per child and sent in the app (prototype 'feedback' screen: Mon welcome note for new families, Wed what we
// explored, Fri one observation per child). Pure; honest copy: no numbers, no demand claims (curriculum text guard).
import { textGuardError, type ExpertisePack } from '../curriculum';
import type { MonthRoadmap } from '../teaching';

export type WeeklySuggestion = { day: 'Mon' | 'Wed' | 'Fri'; kind: 'welcome' | 'explored' | 'observation'; text: string;
  status: 'draft'; channel: 'in_app'; approvalPerChild: true };
export type WeeklyInput = { weekStart: string; pack: ExpertisePack; roadmap?: MonthRoadmap | null; newFamilies: boolean; hasChildren: boolean };

const ok = (t: string) => !!t.trim() && t.length <= 80 && !/\d/.test(t) && textGuardError(t) === null;

export function weeklySuggestions(input: WeeklyInput): WeeklySuggestion[] {
  const start = /^\d{4}-\d{2}-\d{2}$/.test(input.weekStart) ? Date.parse(`${input.weekStart}T00:00:00Z`) : NaN;
  if (Number.isNaN(start) || ((start / 86_400_000) % 7 + 7) % 7 !== 4) throw new Error('Choose the Monday of the week.'); // 1970-01-01 was a Thursday
  if (!input.hasChildren) return [];
  const end = start + 7 * 86_400_000;
  const week = input.roadmap?.weeks.find(w => w.sessions.some(s => { const t = Date.parse(`${s.date}T00:00:00Z`); return t >= start && t < end; }));
  const theme = week && ok(week.theme) ? week.theme.trim() : input.pack.copy.monthTheme;
  const draft = (day: WeeklySuggestion['day'], kind: WeeklySuggestion['kind'], text: string): WeeklySuggestion => ({ day, kind, text, status: 'draft', channel: 'in_app', approvalPerChild: true });
  const out: WeeklySuggestion[] = [];
  if (input.newFamilies) out.push(draft('Mon', 'welcome', 'Welcome note for new families'));
  out.push(draft('Wed', 'explored', `What we explored: ${theme}`));
  out.push(draft('Fri', 'observation', 'One observation per child'));
  return out.filter(x => ok(x.text));
}
