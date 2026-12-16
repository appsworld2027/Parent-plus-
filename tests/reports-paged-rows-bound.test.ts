// Lane P204 (perf triage): pagedRows loops "while a page is full". A server (or test double) that ignores the range and always
// returns a full page made it loop forever, growing the array about 100 MB a second until Chromium killed the tab
// ("Target crashed"; found with 500 classes in the V4+ perf harness, whose fixture ignored offsets). Real PostgREST honours the
// range, so this is a safety bound: past MAX_PAGES the read fails loudly instead of eating the device's memory.
import { describe, expect, it } from 'vitest';
import { MAX_PAGES, pagedRows } from '../src/reports/data';

const client = (rowsFor: (from: number) => number) => ({ from: () => { let from = 0; const b: any = { select: () => b, eq: () => b, order: () => b,
  range: (a: number) => { from = a; return Promise.resolve({ data: Array.from({ length: rowsFor(from) }, (_, i) => ({ id: `r${from + i}` })), error: null }); } }; return b; } });

describe('pagedRows is bounded', () => {
  it('reads every page until a short one (unchanged behaviour)', async () => {
    const rows = await pagedRows(client(from => (from < 1000 ? 500 : 120)), 'students', 'id', 'a');
    expect(rows).toHaveLength(1120);
  });
  it('a source that always returns a full page fails after MAX_PAGES instead of looping forever', async () => {
    let calls = 0;
    const c = client(() => { calls++; return 500; });
    await expect(pagedRows(c, 'class_sessions', 'id', 'a')).rejects.toThrow(/too many rows/i);
    expect(calls).toBeLessThanOrEqual(MAX_PAGES + 1);
  });
});
