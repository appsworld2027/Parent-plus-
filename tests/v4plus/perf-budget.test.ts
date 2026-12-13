// W2.15 Performance gates (docs/engineering/coach-v4plus/ARCHITECTURE.md section 17; BUILD-PLAN W2.15).
// Times every W0/W1 engine on a generated worst-case coach: 20 batches × 28 days (the batch limit in section 17), three
// sessions a week each, mixed lengths, tight gaps, overlaps, holidays and a long Try This history. Fictional data only.
//
// Budget: each engine call < 50 ms (ENGINE_BUDGET_MS). CI margin: CI_MARGIN = 4, so the assertion is < 200 ms on the
// median of 7 timed runs after 2 warm-up runs. Why ×4: shared CI runners and agent sandboxes are often 2–3× slower than a
// laptop and noisy; ×4 keeps the gate free of flaky failures while still catching an accidental O(n²) or O(n³) change
// (those cost seconds on this fixture, not milliseconds). Measured timings are printed so a PR can quote them.
// A new engine adds its case here in the same PR (AI-BUILD-LOOP.md step 7).
import { describe, expect, it } from 'vitest';
import { getPack, classifyExpertise } from '../../src/curriculum';
import { buildContext, composeFeed } from '../../src/experience';
import { coachingGlance, scheduleObservations } from '../../src/insights';
import { derivePersona } from '../../src/persona';
import { buildPlan, buildRoadmap, nextSession, pickTryThis, type IdeaHistory } from '../../src/teaching';
import { addDays, batch, NOW, TZ, weekly } from './fixtures';
import type { ClassSession } from '../../src/classes/model';

export const ENGINE_BUDGET_MS = 50;
export const CI_MARGIN = 4;
const LIMIT = ENGINE_BUDGET_MS * CI_MARGIN;

const NAMES = ['Little Strokes', 'Sketching Juniors', 'Drawing Club', 'Jolly Phonics', 'Tumble Tots Gym', 'Watercolour Weekend', 'Chess Minis', 'Story Circle'];
const DAY_SETS = [[1, 3, 5], [2, 4, 6], [1, 4, 6], [0, 2, 5], [3, 5, 6]];
const batches = Array.from({ length: 20 }, (_, i) => batch(`b${i + 1}`, `${NAMES[i % NAMES.length]} ${i + 1}`));
const sessions: ClassSession[] = batches.flatMap((b, i) => {
  const hour = 7 + (i % 13); // 07:00–19:00, so some batches share an hour (overlaps) and some sit back to back (tight gaps)
  const minutes = [30, 45, 60, 90][i % 4];
  return weekly(b.id, DAY_SETS[i % DAY_SETS.length], `${String(hour).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, minutes, '2026-12-14', 28);
});
const holidays = Array.from({ length: 10 }, (_, i) => ({ on_date: addDays('2026-12-14', i * 9), name: `Holiday ${i + 1}` }));
const history: IdeaHistory = Array.from({ length: 60 }, (_, i) => ({ id: `idea-${i}`, state: 'shown' as const, date: addDays('2026-10-01', i) }));
const drawing = getPack('drawing');
const persona = derivePersona({ profileName: 'Ananya Rao', batches });
const schedule = { batches, sessions, now: NOW, timezone: TZ };

function median(fn: () => unknown): number {
  for (let i = 0; i < 2; i++) fn();
  const runs: number[] = [];
  for (let i = 0; i < 7; i++) { const t = performance.now(); fn(); runs.push(performance.now() - t); }
  runs.sort((a, b) => a - b);
  return runs[3];
}

const cases: [string, () => unknown][] = [
  ['persona (derivePersona)', () => derivePersona({ profileName: 'Ananya Rao', batches })],
  ['classifier ×20 batch names', () => batches.map(b => classifyExpertise(b.name))],
  ['schedule observations', () => scheduleObservations({ ...schedule, holidays })],
  ['glance', () => coachingGlance(schedule)],
  ['next session', () => nextSession(sessions, NOW)],
  ['planner (90 min)', () => buildPlan({ pack: drawing, minutes: 90 })],
  ['Try This (60-day history)', () => pickTryThis({ pack: drawing, coachId: 'coach-perf', date: '2026-12-14', history })],
  ['roadmap (28 days)', () => buildRoadmap({ pack: drawing, batchId: 'b1', sessions, now: NOW, timezone: TZ })],
  ['context + Today feed', () => composeFeed(buildContext({
    coachId: 'coach-perf', persona, now: NOW, timezone: TZ, batches, sessions, holidays, studentCount: 400,
    behaviour: { opened: [], dismissed: [], ideas: history }, operational: [], page: 'draft',
  }))],
];

describe(`V4+ engine performance budget (< ${ENGINE_BUDGET_MS} ms, asserted < ${LIMIT} ms with CI margin ×${CI_MARGIN})`, () => {
  it('the fixture is the worst case named in section 17: 20 batches, 28 days', () => {
    expect(batches).toHaveLength(20);
    expect(sessions.length).toBeGreaterThanOrEqual(20 * 12 - 20);
  });
  it.each(cases)('%s', (name, fn) => {
    const ms = median(fn);
    console.log(`perf-budget ${name}: ${ms.toFixed(2)} ms (budget ${ENGINE_BUDGET_MS}, limit ${LIMIT})`);
    expect(ms).toBeLessThan(LIMIT);
  });
});
