// P204 (QA P209 on #593): pagedAll in MonthlyReportCard (used by the monthly report and the child cards list) pages 500 at a time and
// must stop with "Too many rows" when the source ignores the range. The fake stops being infinite after 1,000 calls so a missing
// bound fails the assertion instead of hanging the run.
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'u1' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/reports/ChildCardPanel', () => ({ ChildCardPanel: () => null }));
vi.mock('../../src/reports/sendReport', () => ({ isSentReport: () => false, sendMonthlyReportInApp: async () => ({}) }));
import { MAX_PAGES } from '../../src/shared/paging';
import { pagedAll } from '../../src/reports/MonthlyReportCard';

describe('pagedAll is bounded', () => {
  it('a source that ignores the range fails with "Too many rows"', async () => {
    let calls = 0;
    await expect(pagedAll(() => { calls++; return Promise.resolve({ data: Array.from({ length: calls < 1000 ? 500 : 0 }, () => ({ id: 'r' })), error: null }); })).rejects.toThrow(/too many rows/i);
    expect(calls).toBeLessThanOrEqual(MAX_PAGES + 1);
  });
  it('reads every page until a short one (unchanged behaviour)', async () => {
    const rows = await pagedAll((from) => Promise.resolve({ data: Array.from({ length: from < 500 ? 500 : 120 }, () => ({ id: 'r' })), error: null }));
    expect(rows).toHaveLength(620);
  });
});
