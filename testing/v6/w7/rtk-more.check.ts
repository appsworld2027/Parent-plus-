// Lane RTK (round 9): how many lessons the gate leaves, how much doing a 60 minute lesson holds, and the ages read from class names of QA-DEF-13499.
import { appendFileSync } from 'node:fs';
import { it } from 'vitest';
const say = (...a: unknown[]) => appendFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtk/more.txt', a.join(' ') + '\n');
const T = process.env.RTE_TREE!;
it('more', async () => { const C: any = await import(`${T}/src/curriculum/index.ts`), L: any = await import(`${T}/src/teaching/index.ts`), X: any = await import(`${T}/src/experience/index.ts`), M: any = await import(`${T}/src/v6/classes/month.ts`);
  for (const code of ['gymnastics', 'martial_arts', 'yoga', 'skating', 'badminton', 'football', 'dance']) { const p = await C.loadPack(code), g = X.todaySafePack(p); say(code, 'V6 plan may choose from', g.sessionTemplates.filter((t: any) => { try { L.buildPlan({ pack: g, minutes: 60, templateId: t.id }); return true; } catch { return false; } }).map((t: any) => t.id).join(','), '| V6 off', L.chooseTemplates({ pack: p }).map((t: any) => t.id).join(',')); }
  for (const n of ['Sunshine Group', 'Little ones', 'Babies', 'Tiny Tots', 'Toddlers', 'Under 7', 'Teens', 'Seniors', 'Class 5', 'Ages 6-8', '13+']) { const band = C.agesOfClass({ className: n }), out = ['martial_arts', 'skating', 'gymnastics'].map(c => { const m = M.fourWeeks(C.getPack(c), band); return `${c}: ${m ? m.weeks.map((w: any) => w.theme).join('/') : 'none'}`; }); say(n, '->', band ?? 'unknown', '|', out.join(' | ')); } });
