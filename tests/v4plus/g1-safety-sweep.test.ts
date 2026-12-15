// G+1 safety sweep (QA P145, gate review 14 Dec): every plan/idea entry point × age band × kit obeys the ONE agreed rule,
// the engine's fitsGate (src/teaching/planner.ts), and none throws. Fictional data only. Committed by P133 (lane L2) as a
// permanent test for G+1 blockers B1 (studios) and B2 (trialConcept, P131, fixed on root 21c083e6).
import { expect, it } from 'vitest';
import { getPack, type AgeBand, type ExpertisePack } from '../../src/curriculum';
import { buildRoadmap, chooseTemplates, fitsGate, pickTryThis, safePlan } from '../../src/teaching';
import { roadmapRowPlan, studioPlan, tryThisPack } from '../../src/space';
import { trialConcept } from '../../src/possibilities';
import { todaySafePack } from '../../src/experience/context';
import { NOW, TZ, weekly } from './fixtures';

const CODES = ['drawing', 'phonetics', 'gymnastics', 'football', 'dance', 'yoga', 'skating', 'martial_arts', 'chess', 'handwriting', 'maths', 'music', 'storytelling', 'tuition', 'general'];
const BANDS: (AgeBand | undefined)[] = [undefined, '3-5', '6-8', '9-12', '13+'];

function sweep(): { out: string[]; swept: string[] } {
  const out: string[] = []; const swept: string[] = [];
  for (const code of CODES) {
    let pack: ExpertisePack; try { pack = getPack(code as never); } catch { continue; }
    if (!pack.physical || swept.includes(pack.code)) continue;
    swept.push(pack.code);
    const all = [...new Set([...pack.sessionTemplates, ...pack.activities].flatMap(x => x.equipment))];
    const KITS: (string[] | undefined)[] = [undefined, [], ['open floor space'], ['open floor space', 'mats'], all];
    for (const ageBand of BANDS) for (const equipment of KITS) {
      const s = { ageBand, equipment }; const tag = `${pack.code} ${ageBand ?? '?'} [${equipment?.join('/') ?? '?'}]`;
      const T = (id: string) => pack.sessionTemplates.find(t => t.id === id)!;
      const A = (id: string) => pack.activities.find(a => a.id === id)!;
      const bad = (where: string, item: { id: string; ageBands: AgeBand[]; equipment: string[] } | undefined) => { if (item && !fitsGate(pack, s, item)) out.push(`${tag} ${where}: ${item.id}`); };
      const tryCall = (where: string, f: () => void) => { try { f(); } catch (e) { out.push(`${tag} ${where} THREW ${String((e as Error).message).slice(0, 60)}`); } };
      tryCall('chooseTemplates', () => chooseTemplates({ pack, ...s }).forEach(t => bad('chooseTemplates', t)));
      tryCall('safePlan', () => { const p = safePlan({ pack, minutes: 45, ...s }).plan; if (p) bad('safePlan', T(p.templateId)); });
      tryCall('pickTryThis', () => { const i = pickTryThis({ pack, coachId: 'c', date: '2026-12-14', history: [], ...s }); if (i) bad('pickTryThis', A(i.id)); });
      tryCall('studioPlan', () => { const r = studioPlan({ pack, minutes: 45, ...s }); if (r.plan) bad('studioPlan', T(r.plan.templateId)); });
      tryCall('tryThisPack', () => tryThisPack(pack, s).activities.forEach(a => bad('tryThisPack', a)));
      tryCall('todaySafePack', () => { const p = todaySafePack(pack, s); p.sessionTemplates.forEach(t => bad('today.tpl', t)); p.activities.forEach(a => bad('today.act', a)); });
      tryCall('trialConcept', () => { const c = trialConcept(pack, s); if (c.available && c.specific) bad('trial', T(c.templateId)); });
      tryCall('roadmapRow', () => {
        const r = buildRoadmap({ pack, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand });
        for (const x of r.weeks.flatMap(w => w.sessions)) { const k = roadmapRowPlan(r, x.sessionId, pack, s); if (k.kind === 'plan') bad('roadmapRow', T(k.plan.templateId)); }
      });
    }
  }
  return { out, swept };
}

it('G+1 sweep: no entry point offers an item the agreed gate rules out, and none throws', () => {
  const { out, swept } = sweep();
  expect(swept).toContain('gymnastics');
  expect(out).toEqual([]);
});
