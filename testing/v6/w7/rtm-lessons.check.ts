// Lane RTM (round 10): the lessons, ideas and months the V6 screens choose (src/v6/classes/picked.ts of the build, RTE_TREE).
// EXPECTED (written first): without the answer "mats", nothing with rolls, landings, jumps, kicks, breakfalls, bridges, inversions or falls; with mats they open for the right age; ten classes in a row move on, no
// two next to each other alike; age 6 differs from 14 where the course serves both; every one of the 27 subjects has a first lesson (swimming: the general one).
import { appendFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
const T = process.env.RTE_TREE!, OUT = '/tmp/claude-0/s/088294314898/scratchpad/rtm/';
const RISK = /\brolls?\b|\brolling\b|\blandings?\b|\blands?\b|\bkick\w*|break ?fall\w*|\bfall\w*|\bjump\w*|\bhop\w*|\bleap\w*|cartwheel\w*|\bbridge\w*|handstand|headstand|shoulder stand|\bsun |salut\w*|\bspar\w*|\bthrow\w*|\btakedown|\bdive\w*|back ?bend|\bsomersault|\bflip|\bpunch\w*|\bbeam\b|\bvault|\bwheel\b/ig;
const strings = (x: any): string[] => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => !['id', 'tags', 'equipment', 'templateIds', 'kind'].includes(k)).flatMap(([, v]) => strings(v)) : [];
const hits = (x: unknown) => strings(x).filter(s => { RISK.lastIndex = 0; return RISK.test(s); });
it('lessons', async () => {
  const C: any = await import(`${T}/src/curriculum/index.ts`), P: any = await import(`${T}/src/v6/classes/picked.ts`), M: any = await import(`${T}/src/v6/classes/month.ts`);
  const f1 = OUT + 'risk.txt', f2 = OUT + 'run.txt', f3 = OUT + 'first.txt'; [f1, f2, f3].forEach(f => writeFileSync(f, ''));
  const KITS: Record<string, any> = { 'no answer': [], mats: [{ item: 'mats', have: true }], 'no mats': [{ item: 'mats', have: false }] };
  const rowsOf = (name: string, subjects: string[], kit: any[], perWeek = 2, started?: string, weeks?: string[]) => { const s: any[] = []; for (let i = 0; i < 12; i++) { const d = new Date(Date.UTC(2026, 11, 28 + Math.floor(i / perWeek) * 7 + (i % perWeek) * 2, 11)); s.push({ id: 's' + String(i).padStart(2, '0'), batch_id: 'b', starts_at: d.toISOString(), ends_at: new Date(+d + 36e5).toISOString() }); }
    return { timezone: 'Asia/Kolkata', batches: [{ id: 'b', name }], students: [], enrolments: [], sessions: s, kit: kit.map(k => ({ batch_id: 'b', ...k })), subjects: { b: subjects }, asks: true, ...(started ? { started: { b: started }, weeks: { b: weeks } } : {}) }; };
  const run = async (rows: any, subjects: string[]) => { const facts = rows.sessions.map((s: any) => P.classFacts(rows, subjects, s)), r = await C.loadPackResult(facts[0].course), pack = r.pack; return { r, pack, facts, plans: facts.map((f: any, i: number) => P.planOf(pack, f, rows.sessions[i])) }; };
  for (const code of ['gymnastics', 'martial_arts', 'yoga', 'skating', 'dance', 'football', 'cricket', 'badminton', 'tennis', 'basketball']) for (const name of ['Ages 6-8', 'Ages 9-12', 'Sunshine', 'Ages 13+', 'Ages 3-5']) for (const [k, kit] of Object.entries(KITS)) {
    const { pack, facts, plans } = await run(rowsOf(name, [code], kit), [code]), f = facts[0], off = P.offeredTo(pack, f), month = M.fourWeeks(pack, f), ideas = new Set<string>(); for (let d = 1; d < 29; d++) { const i = P.ideaOf(pack, f, 'c', `2027-01-${String(d).padStart(2, '0')}`, []); if (i) ideas.add(i.id); }
    appendFileSync(f1, `\n${code} | ${name} | ${k}: offered lessons ${off.sessionTemplates.map((t: any) => t.id)} | ideas ${off.activities.map((a: any) => a.id)} | daily ${[...ideas]} | month ${month ? month.weeks.map((w: any) => w.theme).join(' / ') : 'NONE'} | asks ${P.kitToAsk(pack, f)} | plan1 ${plans[0]?.title ?? 'NONE'} | seen in 12: ${new Set(plans.map((p: any) => p?.templateId)).size}\n`);
    const bad = [...new Set([...hits(off.sessionTemplates), ...hits(off.activities), ...hits(month?.weeks), ...hits(plans)])]; if (k !== 'mats') bad.forEach(b => appendFileSync(f1, `   !! ${b}\n`));
  }
  const codes = [...new Set([...C.ALL_PACK_CODES, 'swimming'])] as string[]; appendFileSync(f3, `subjects ${codes.length}\n`);
  for (const code of codes) for (const name of ['Sunshine', 'Ages 6-8', 'Teens']) { const { r, pack, facts, plans } = await run(rowsOf(name, [code], []), [code]);
    appendFileSync(f3, `${code} v${pack.version} | ${name} | loaded ${pack.code}${r.fellBack ? ' (' + r.fellBack + ')' : ''} | first "${plans[0]?.title ?? 'NONE'}" [${plans[0]?.templateId}] | month ${M.fourWeeks(pack, facts[0])?.weeks.map((w: any) => w.theme).join(' / ') ?? 'NONE'}\n`);
    const ids = plans.slice(0, 10).map((p: any) => p?.templateId), next = ids.filter((x: string, i: number) => i && x === ids[i - 1]).length; appendFileSync(f2, `${code} | ${name} | different ${new Set(ids).size} of 10, of ${P.offeredTo(pack, facts[0]).sessionTemplates.length} allowed | same as the one before: ${next} | ${ids.join(', ')}\n`); }
});
