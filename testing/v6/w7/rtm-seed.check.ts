// Lane RTM (round 10): the course file of the Courses page (and so the server's drafts, which a second load leaves unchanged) against the courses in the app.
import { writeFileSync, readFileSync } from 'node:fs';
import { it } from 'vitest';
const T = process.env.RTE_TREE!; const LISTS = ['sessionTemplates', 'activities', 'roadmaps', 'feedbackWords', 'parentQuestions', 'tips', 'growthIdeas'];
const s = (v: any): any => Array.isArray(v) ? v.map(s) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => [k, s(v[k])])) : v;
it('seed', async () => { const C: any = await import(`${T}/src/curriculum/index.ts`), seed = JSON.parse(readFileSync(`${T}/public/admin/course-seed.json`, 'utf8')), out: string[] = [`app codes ${C.ALL_PACK_CODES.length}; page courses ${seed.courses.filter((c: any) => c.id.startsWith('course:')).length}; held on page ${JSON.stringify(seed.held)}`];
  for (const code of C.ALL_PACK_CODES) { const p = await C.loadPack(code), row = seed.courses.find((c: any) => c.id === `course:${code}`); if (!row) { out.push(`${code}: not on the page; app shows ${p.code}, held=${C.courseHeld(code)}`); continue; }
    const mine = LISTS.flatMap(l => (p[l] ?? []).map((body: any) => ({ list: l, body }))); out.push(`${code}: app v${p.version} page v${row.version}, items ${mine.length}/${row.items.length}, ${JSON.stringify(s(mine)) === JSON.stringify(s(row.items)) ? 'the same words' : '!! DIFFERENT'}`); }
  writeFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtm/seed.txt', out.join('\n') + '\n'); });
