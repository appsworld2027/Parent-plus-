// G+1 safety sweep (QA P145, gate review 14 Dec): every plan/idea entry point × age band × kit obeys the ONE agreed rule,
// the engine's fitsGate (src/teaching/planner.ts), and none throws. Fictional data only. Committed by P133 (lane L2) as a
// permanent test for G+1 blocker B1 (studios) at P145's request; trialConcept is blocker B2 (P131).
import { expect, it } from 'vitest';
// trialConcept (B2, P131) runs in its own it.fails tracker below until its fix lands; then fold it back into the main sweep.
import { getPack, type AgeBand, type ExpertisePack } from '../../src/curriculum';
import { buildRoadmap, chooseTemplates, fitsGate, pickTryThis, safePlan } from '../../src/teaching';
import { roadmapRowPlan, studioPlan, tryThisPack } from '../../src/space';
import { trialConcept } from '../../src/possibilities';
import { todaySafePack } from '../../src/experience/context';
import { NOW, TZ, weekly } from './fixtures';

const CODES = ['drawing', 'phonetics', 'gymnastics', 'football', 'dance', 'yoga', 'skating', 'martial_arts', 'chess', 'handwriting', 'maths', 'music', 'storytelling', 'tuition', 'general'];
const BANDS: (AgeBand | undefined)[] = [undefined, '3-5', '6-8', '9-12', '13+'];

function sweep(only: 'all-but-trial' | 'trial'): { out: string[]; swept: string[] } {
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
      if (only === 'trial') { tryCall('trialConcept', () => { const c = trialConcept(pack, s); if (c.specific) bad('trial', T(c.templateId)); }); continue; }
      tryCall('chooseTemplates', () => chooseTemplates({ pack, ...s }).forEach(t => bad('chooseTemplates', t)));
      tryCall('safePlan', () => { const p = safePlan({ pack, minutes: 45, ...s }).plan; if (p) bad('safePlan', T(p.templateId)); });
      tryCall('pickTryThis', () => { const i = pickTryThis({ pack, coachId: 'c', date: '2026-12-14', history: [], ...s }); if (i) bad('pickTryThis', A(i.id)); });
      tryCall('studioPlan', () => { const r = studioPlan({ pack, minutes: 45, ...s }); if (r.plan) bad('studioPlan', T(r.plan.templateId)); });
      tryCall('tryThisPack', () => tryThisPack(pack, s).activities.forEach(a => bad('tryThisPack', a)));
      tryCall('todaySafePack', () => { const p = todaySafePack(pack, s); p.sessionTemplates.forEach(t => bad('today.tpl', t)); p.activities.forEach(a => bad('today.act', a)); });
      tryCall('roadmapRow', () => {
        const r = buildRoadmap({ pack, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand });
        for (const x of r.weeks.flatMap(w => w.sessions)) { const k = roadmapRowPlan(r, x.sessionId, pack, s); if (k.kind === 'plan') bad('roadmapRow', T(k.plan.templateId)); }
      });
    }
  }
  return { out, swept };
}

it('G+1 sweep: no entry point offers an item the agreed gate rules out, and none throws', () => {
  const { out, swept } = sweep('all-but-trial');
  expect(swept).toContain('gymnastics');
  expect(out).toEqual([]);
});
// B2 (lane P131): trialConcept still throws for gymnastics with only open floor space and for 13+. Expected to fail until
// P131's fix lands; it then turns red here and must be folded back into the main sweep above.
it.fails('G+1 sweep, trialConcept (B2, P131): no throw and no item the gate rules out', () => {
  const { out, swept } = sweep('trial');
  expect(swept).toContain('gymnastics');
  expect(out).toEqual([]);
});
