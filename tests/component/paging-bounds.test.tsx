// Lane P204: every "page while a page is full" read must stop with "Too many rows" when the source ignores the range and always
// answers a full page (the V4+ perf harness crashed a tab that way: the array grew ~100 MB/s). Real PostgREST honours the range, so
// real data behaves as before (the existing service tests cover that). Each loop gets its own case: the named table is the one that
// never ends; every other table answers one short page. The fake stops being infinite after 1,000 calls so a missing bound fails the
// assertion (calls > MAX_PAGES + 1) instead of hanging the run.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_PAGES } from '../../src/shared/paging';

const state = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { infinite: '', calls: 0 }; });
const row = { id: 'r1', name: 'Fictional', student_id: 's1', observation_id: 'r1', batch_id: 'b1', session_id: 's1', child_id: 'c1', recorded_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z', status: 'recorded' };
vi.mock('expo-crypto', () => ({ randomUUID: () => 'u1' }));
vi.mock('../../src/auth/client', () => {
  const builder = (table: string): unknown => new Proxy({}, { get: (_t, key) => {
    if (key === 'then') return (res: (v: unknown) => void) => res({ data: table === 'class_sessions' ? [{ ...row, id: 's1', starts_at: '2026-12-10T10:00:00Z', ends_at: '2026-12-10T11:00:00Z', status: 'scheduled' }] : table === 'parent_feedback_handoffs' ? [{ student_id: 's1', media_ids: ['m1'], state: 'approved' }] : [], error: null });
    if (key === 'range') return (a: number, b: number) => {
      const size = b - a + 1, infinite = table === state.infinite && state.calls < 1000;
      if (table === state.infinite) state.calls++;
      const out = { data: Array.from({ length: infinite ? size : a === 0 ? 3 : 0 }, () => ({ ...row })), error: null };
      const after: unknown = new Proxy({}, { get: (_x, k) => (k === 'then' ? (res: (v: unknown) => void) => res(out) : () => after) }); // a builder can still be chained after .range()
      return after;
    };
    return () => builder(table);
  } });
  return { supabase: { from: (t: string) => builder(t), rpc: () => Promise.resolve({ data: [], error: null }), storage: { from: () => ({ createSignedUrls: () => Promise.resolve({ data: [], error: null }) }) } } };
});
import { loadRoster, loadPauses, loadStudentSignals } from '../../src/roster/service';
import { loadFeeContext, loadOverdueInvoices } from '../../src/fees/service';
import { loadObservationContext } from '../../src/observations/service';
import { loadParentData } from '../../src/parent/service';
import { loadClassMedia, loadPortfolio } from '../../src/class-media/service';
import { loadNeedsYouData } from '../../src/today/service';
import { loadLastNotes } from '../../src/today/spotlightService';
import { loadAttendanceWindow } from '../../src/today/todayTilesService';
import { studentPhotoThumbnails } from '../../src/photos/service';
import { loadChildNames } from '../../src/coachpage/service';
import { paged } from '../../src/reports/AcademyReportCard';

const D = '2026-12-14';
const cases: [string, string, () => Promise<unknown>][] = [
  ['roster students', 'students', () => loadRoster('a')],
  ['roster signals: attendance', 'attendance', () => loadStudentSignals('a', D)],
  ['roster signals: invoices', 'fee_invoice_balances', () => loadStudentSignals('a', D)],
  ['fees context: enrolments', 'enrolments', () => loadFeeContext('a')],
  ['fees overdue invoices', 'fee_invoice_balances', () => loadOverdueInvoices('a', D)],
  ['observations roster', 'students', () => loadObservationContext('a')],
  ['parent data', 'family_children', () => loadParentData('f')],
  ['class media consents', 'coach_media_consents', () => loadClassMedia('a', null)],
  ['spotlight: notes', 'observations', () => loadLastNotes('a', new Set(['s1']))],
  ['spotlight: recipients', 'observation_recipients', () => loadLastNotes('a', new Set(['s1']))],
  ['today tiles: attendance marks', 'attendance', () => loadAttendanceWindow('a', new Date('2026-12-14T06:00:00Z'), (globalThis as { __client?: unknown }).__client)],
  ['photos thumbnails', 'coach_photos', () => studentPhotoThumbnails('a')],
  ['coach page child names', 'students', () => loadChildNames()],
  ['report card pager', '', () => { let n = 0; return paged(() => { n++; return Promise.resolve({ data: Array.from({ length: n < 1000 ? 1000 : 0 }, () => ({ ...row })), error: null }); }).finally(() => { state.calls = n; }); }],
];

beforeEach(async () => { state.calls = 0; (globalThis as { __client?: unknown }).__client = (await import('../../src/auth/client')).supabase; });
describe('paged reads are bounded', () => {
  it.each(cases)('%s: a source that ignores the range fails with "Too many rows"', async (_name, table, run) => {
    state.infinite = table;
    await expect(run()).rejects.toThrow(/too many rows/i);
    expect(state.calls).toBeLessThanOrEqual(MAX_PAGES + 1);
  });
  // Needs-you loads three parts independently: a runaway feedback read marks that part failed instead of rejecting the card.
  it('today needs-you: observations ends and the feedback part is marked failed', async () => {
    state.infinite = 'observations';
    await expect(loadNeedsYouData('a', D)).resolves.toMatchObject({ feedbackFailed: true });
    expect(state.calls).toBeLessThanOrEqual(MAX_PAGES + 1);
  });
  it('roster pauses are optional: a runaway read ends and shows no pauses', async () => {
    state.infinite = 'enrolment_pauses';
    await expect(loadPauses('a')).resolves.toEqual([]);
    expect(state.calls).toBeLessThanOrEqual(MAX_PAGES + 1);
  });
  it('class media portfolio consents: a source that ignores the range fails with "Too many rows"', async () => {
    state.infinite = 'coach_media_consents';
    await expect(loadPortfolio('a', 's1')).rejects.toThrow(/too many rows/i);
    expect(state.calls).toBeLessThanOrEqual(MAX_PAGES + 1);
  });
});
