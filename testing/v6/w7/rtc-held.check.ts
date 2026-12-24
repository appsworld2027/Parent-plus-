// Lane RTC, section 4: a course is marked held in its manifest (in memory only), then every way the app asks for a course is tried. EXPECTED (written first): none of its own words; the coach gets the general course.
import { it } from 'vitest';
import { getPack, loadPack, loadPackResult, PACK_LOADERS, PACK_MANIFESTS, peekPack, resolveCurriculum } from '../../../src/curriculum';
import * as curriculum from '../../../src/curriculum';
import { ideaFor, planFor } from '../../../src/v6/today/teach';
import { fourWeeks } from '../../../src/v6/classes/month';
void resolveCurriculum;
const own = (p: any, text: string) => [...p.sessionTemplates, ...p.activities].map((x: any) => x.title).concat(p.roadmaps.flatMap((r: any) => r.weeks.map((w: any) => w.theme))).filter((x: string) => text.includes(JSON.stringify(x).slice(1, -1)));
const s = { id: 's', batch_id: 'b', starts_at: '2026-12-24T10:00:00Z', ends_at: '2026-12-24T11:00:00Z' };
it('held', async () => {
  for (const code of ['football', 'chess', 'yoga', 'drawing', 'phonetics', 'gymnastics'] as const) {
    const file = await (PACK_LOADERS as any)[code](); (PACK_MANIFESTS as any)[code].held = 'A named person must read this first.';
    const r = await loadPackResult(code), say = (n: string, x: unknown) => { const hit = own(file, JSON.stringify(x) ?? ''); console.log(code, n, hit.length ? `LEAK ${hit.slice(0, 5).join(' | ')}` : 'clean', JSON.stringify(x)?.slice(0, 110)); };
    say('loadPackResult ' + r.fellBack + ' -> ' + r.pack.code, r.pack); say('month offered', fourWeeks(r.pack as never));
    console.log(code, 'peek', !!peekPack(code)); const g = getPack(code); say('getPack -> ' + g.code, g); say('Today plan', planFor(code, s)); say('Today idea', ideaFor(code, 'coach', '2026-12-24')); say('feedback skills', g.observationDimensions); say('coach is told', r.errors);
    delete (PACK_MANIFESTS as any)[code].held;
  }
  const late = await loadPack('football'); (PACK_MANIFESTS as any).football.held = 'x'; console.log('held after it was opened this session ->', (await loadPackResult('football')).pack.code, late.code); delete (PACK_MANIFESTS as any).football.held; void curriculum;
});
