// A week that is named after both sides brings the backhand, and none before the forehand (P297, 25 Dec 2026).
import { expect, it } from 'vitest';
import { tennis } from '../src/curriculum/packs/tennis';
import { readFileSync } from 'node:fs';
it('"both sides" never stands over a week without the backhand, and the names are ones the database knows', () => {
  const known = readFileSync('supabase/candidates/202612231970_v6_plan_names.sql', 'utf8').split('\n');
  for (const r of tennis.roadmaps) { let had: string[] = []; for (const w of r.weeks) { had = [...had, ...w.templateIds]; if (/both sides|backhand/i.test(w.theme)) expect(w.templateIds, `${r.id}: ${w.theme}`).toContain('tn-backhand'); if (/forehand/i.test(w.theme)) expect(w.templateIds).toContain('tn-forehand'); expect(known).toContain(w.theme); } expect(had.indexOf('tn-forehand')).toBeLessThan(had.indexOf('tn-backhand')); }
});
