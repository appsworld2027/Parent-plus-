// Which single piece of kit, left unnamed by the coach, takes lessons or the month away. GATE_TREE = the checkout, GATE_OUT = a folder for kit.txt.
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
it('one piece not named', async () => {
  const T = process.env.GATE_TREE ?? process.cwd(), out: string[] = []; // A held course is not part of the app any more; its file is read through tests/support/courses.ts.
  const PACK_LOADERS = await import(`${T}/tests/support/courses.ts`).then(m => m.COURSE_FILES, async () => (await import(`${T}/src/curriculum/registry.ts`)).PACK_LOADERS); const { safeCourse, pickLesson } = await import(`${T}/src/curriculum/pick.ts`);
  for (const c of ['skating', 'football', 'cricket', 'tennis', 'swimming']) { const p = await PACK_LOADERS[c](); const all = [...new Set<string>([...p.sessionTemplates, ...p.activities].flatMap((t: any) => t.equipment))];
    for (const ageBand of ['6-8', '9-12']) { const count = (equipment?: string[]) => { const s = safeCourse(p, { ageBand, equipment }); return `${s.sessionTemplates.length} lessons ${s.roadmaps.map((r: any) => r.id).join('+') || 'NO MONTH'}`; }; const full = count(all); out.push(`${c} ${ageBand}: all kit ${full}; nothing said ${count()}`);
      for (const k of all) { const n = count(all.filter(x => x !== k)); if (n !== full) out.push(`   without "${k}": ${n}`); } } }
  if (process.env.GATE_OUT) writeFileSync(`${process.env.GATE_OUT}/kit.txt`, out.join('\n'));
});
