// G+4 evidence (lane P195): "Today renders under 300 ms of engine time on a 20-batch fixture" (02-ROADMAP G+4).
// Engine time = everything Today does before it paints: classify batch names, derive the persona, build the context, compose
// the feed. Worst case: 20 batches x 28 days, 400 learners, long Try This history, urgent work, three coach types.
// Median of 9 timed runs after 3 warm-ups. Budget 300 ms; set G4_TODAY_BUDGET_MS to prove the test can go red (mutation
// check in G4-W5-GATE.md). Measured timings are printed. Fictional data only.
import { describe, expect, it } from 'vitest';
import { classifyExpertise } from '../../src/curriculum';
import { buildContext, composeFeed } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { addDays, batch, NOW, TZ, weekly } from './fixtures';

export const TODAY_BUDGET_MS = Number(process.env.G4_TODAY_BUDGET_MS ?? 300);
const NAMES = ['Little Strokes', 'Sketching Juniors', 'Drawing Club', 'Jolly Phonics', 'Tumble Tots Gym', 'Watercolour Weekend', 'Chess Minis', 'Story Circle', 'Bharatanatyam Basics', 'Karate Kids'];
const DAYS = [[1, 3, 5], [2, 4, 6], [1, 4, 6], [0, 2, 5], [3, 5, 6]];
const batches = Array.from({ length: 20 }, (_, i) => batch(`b${i + 1}`, `${NAMES[i % NAMES.length]} ${i + 1}`));
const sessions = batches.flatMap((b, i) => weekly(b.id, DAYS[i % DAYS.length], `${String(7 + (i % 13)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, [30, 45, 60, 90][i % 4], '2026-12-14', 28));
const holidays = Array.from({ length: 10 }, (_, i) => ({ on_date: addDays('2026-12-14', i * 9), name: `Holiday ${i + 1}` }));
const history = Array.from({ length: 60 }, (_, i) => ({ id: `idea-${i}`, state: 'shown' as const, date: addDays('2026-10-01', i) }));

function median(fn: () => unknown): number {
  for (let i = 0; i < 3; i++) fn();
  const runs: number[] = [];
  for (let i = 0; i < 9; i++) { const t = performance.now(); fn(); runs.push(performance.now() - t); }
  return runs.sort((a, b) => a - b)[4];
}
const today = (over: { role?: 'owner'; hasStaff?: boolean; now?: Date; declaredCoachType?: 'home_tutor'; operational?: { kind: 'attendance_unmarked'; count: number }[]; page?: 'draft' | 'shared' } = {}) => () => {
  batches.forEach(b => classifyExpertise(b.name));
  const persona = derivePersona({ profileName: 'Ananya Rao', batches, role: over.role, hasStaff: over.hasStaff });
  return composeFeed(buildContext({
    coachId: 'coach-g4', persona, now: over.now ?? NOW, timezone: TZ, batches, sessions, holidays, studentCount: 400,
    declaredCoachType: over.declaredCoachType, behaviour: { opened: [], dismissed: [], ideas: history }, operational: over.operational ?? [], page: over.page ?? 'draft',
  }));
};

describe(`G+4 Today: engine time under ${TODAY_BUDGET_MS} ms on a 20-batch fixture`, () => {
  const cases: [string, () => unknown][] = [
    ['coach, morning, draft page', today()],
    ['home tutor, class time, urgent work, shared page', today({ now: new Date('2026-12-14T03:45:00Z'), declaredCoachType: 'home_tutor', operational: [{ kind: 'attendance_unmarked', count: 3 }], page: 'shared' })],
    ['academy owner with staff', today({ role: 'owner', hasStaff: true })],
  ];
  it('the fixture really is 20 batches over 28 days with sessions for every batch', () => {
    expect(batches).toHaveLength(20);
    expect(new Set(sessions.map(s => s.batch_id)).size).toBe(20);
    expect(sessions.length).toBeGreaterThan(200);
  });
  it.each(cases)('%s: composes a non-empty feed in budget', (name, fn) => {
    const feed = fn() as unknown[];
    expect(Array.isArray(feed) ? feed.length : Object.keys(feed as object).length).toBeGreaterThan(0);
    const ms = median(fn);
    console.log(`[g4-today-perf] ${name}: median ${ms.toFixed(1)} ms (budget ${TODAY_BUDGET_MS})`);
    expect(ms).toBeLessThan(TODAY_BUDGET_MS);
  });
});
