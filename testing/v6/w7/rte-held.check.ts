// Lane RTE: held course, against the build's own source (RTE_TREE = folder of the build). EXPECTED (written first): no words of its own course before a named person has read it; opened before it was held counts too.
import { it } from 'vitest';
const T = process.env.RTE_TREE!, own = (p: any, text: string) => [...p.sessionTemplates, ...p.activities].map((x: any) => x.title).concat(p.roadmaps.flatMap((r: any) => r.weeks.map((w: any) => w.theme)), p.observationDimensions).filter((x: string) => text.includes(JSON.stringify(x)));
const s = { id: 's', batch_id: 'b', starts_at: '2026-12-24T10:00:00Z', ends_at: '2026-12-24T11:00:00Z' };
it('held', async () => {
  const C: any = await import(`${T}/src/curriculum/index.ts`), teach: any = await import(`${T}/src/v6/today/teach.ts`), M: any = await import(`${T}/src/v6/classes/month.ts`);
  for (const code of ['swimming', 'drawing', 'phonetics', 'gymnastics', 'football', 'yoga']) {
    const file = await C.PACK_LOADERS[code](), was = C.PACK_MANIFESTS[code].held; if (!was) C.PACK_MANIFESTS[code].held = 'A named person must read this first.';
    const say = (n: string, x: unknown) => { const g = JSON.stringify(C.peekPack('general')), hit = own(file, JSON.stringify(x) ?? '').filter((h: string) => !g.includes(JSON.stringify(h))); console.log(code, n, hit.length ? `LEAK ${hit.slice(0, 5).join(' | ')}` : 'clean', JSON.stringify(x)?.slice(0, 90)); };
    const r = await C.loadPackResult(code); say(`load ${r.fellBack} -> ${r.pack.code}`, r.pack); say('month', M.fourWeeks(r.pack)); say(`getPack -> ${C.getPack(code).code}`, C.getPack(code)); say('Today plan', teach.planFor(code, s)); say('Today idea', teach.ideaFor(code, 'coach', '2026-12-24')); console.log(code, 'courseHeld', C.courseHeld(code)); if (!was) delete C.PACK_MANIFESTS[code].held;
  }
  const late = await C.loadPack('football'); C.PACK_MANIFESTS.football.held = 'x'; console.log('held after it was opened this session ->', (await C.loadPackResult('football')).pack.code, late.code);
}, 60000);
