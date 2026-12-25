// Lane RTK (round 9): sport safety, every path, against the build's own source (RTE_TREE = folder of the build).
// EXPECTED (written first): nothing with rolls, landings, kicks, breakfalls, sun flows or wheels on any path before the coach said the kit is there; yet a lesson and a month for every sport.
import { appendFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
const T = process.env.RTE_TREE!, OUT = '/tmp/claude-0/s/088294314898/scratchpad/rtk/gate.txt';
const RISK = /\brolls?\b|\brolling\b|\blanding|\bland\b|\bkick|\bpunch|break ?fall|\bfall|\bsun |salutation|\bskat|\bglid|\bwheels?\b|\bjump|\bhop|one (?:leg|foot)|\btree\b|cartwheel|bridge|beam|smash|\bdive|head/ig;
const hits = (x: unknown) => [...new Set((JSON.stringify(x) ?? '').match(RISK) ?? [])].join(',');
it('every path', async () => {
  const C: any = await import(`${T}/src/curriculum/index.ts`), L: any = await import(`${T}/src/teaching/index.ts`), X: any = await import(`${T}/src/experience/index.ts`), M: any = await import(`${T}/src/v6/classes/month.ts`), P: any = await import(`${T}/src/curriculum/pick.ts`);
  writeFileSync(OUT, ''); const say = (...a: string[]) => appendFileSync(OUT, a.join(' ') + '\n');
  for (const code of ['gymnastics', 'martial_arts', 'yoga', 'skating', 'badminton', 'football', 'dance']) {
    const p = await C.loadPack(code), t = (id: string) => p.sessionTemplates.find((x: any) => x.id === id); say(`\n=== ${code} loaded as ${p.code} v${p.version}; basicKit ${p.basicKit}`);
    const gate = X.todaySafePack(p);
    for (const m of [30, 60, 90]) try { const pl = L.buildPlan({ pack: gate, minutes: m }); say(`plan ${m}: ${pl.templateId} "${pl.title}" materials=${pl.materials} risk=[${hits([pl.title, pl.stages])}]`); } catch (e) { say(`plan ${m}: NONE ${(e as Error).message}`); }
    const ideas = new Map<string, number>(); for (let d = 0; d < 60; d++) { const i = L.pickTryThis({ pack: gate, coachId: 'c' + d % 7, date: new Date(Date.UTC(2026, 11, 24 + d)).toISOString().slice(0, 10), history: [] }); const k = i ? `${i.id} [${hits([i.title, i.steps, i.easier, i.harder])}] kit=${i.equipment}` : 'NONE'; ideas.set(k, (ideas.get(k) ?? 0) + 1); }
    say('ideas:', [...ideas.keys()].join(' ; '));
    say('saved ideas list may show:', gate.activities.map((a: any) => `${a.id} "${a.title}" gate=${L.pickTryThis({ pack: { ...gate, activities: [a] }, coachId: 'c', date: '2026-12-24', history: [] }) ? 'ok' : 'HELD'}`).join(' ; '));
    say(`ideas screen warm-up line: "${p.sessionTemplates[0]?.stages.find((s: any) => s.kind === 'warmup')?.title}"`);
    for (const band of [undefined, '3-5', '6-8', '9-12', '13+']) { const m = M.fourWeeks(p, band), ids = [...new Set((m?.weeks ?? []).flatMap((w: any) => w.templateIds))] as string[];
      say(`month ages ${band ?? 'unknown'}: ${m ? `${m.id} "${m.title}" | ${m.weeks.map((w: any) => `${w.theme} (${w.templateIds.map((i: string) => t(i).title + (L.fitsGate?.(p, {}, t(i)) === false ? '*' : '')).join(' + ')})`).join(' | ')} | risk titles=[${hits(m.weeks.map((w: any) => [w.theme, w.templateIds.map((i: string) => t(i).title)]))}] kit=${[...new Set(ids.flatMap(i => t(i).equipment))]}` : 'NONE'}`);
      for (const [n, k] of [['no answer', {}], ['no mats', { lacks: ['mats'] }], ['mats yes', { equipment: ['mats'] }]] as const) { const s = P.safeCourse(p, { ageBand: band, ...k }); const mm = s.roadmaps[0]; say(`   new gate, ${n}: ${s.sessionTemplates.length} lessons, ${s.activities.length} ideas, month ${mm ? `${mm.id}: ${mm.weeks.map((w: any) => w.theme).join(' | ')}` : 'NONE'}`); } }
  }
}, 60000);
