// One safety bound for every "read pages until a short page" loop (P204). Real PostgREST honours .range(), so a loop ends at the last
// short page; a source that ignores the range (a test double, a proxy) would answer a full page forever and the array would grow until
// the tab is killed. Past MAX_PAGES the read fails like any other read error. 200 pages x 500 rows = 100,000 rows, far past any coach.
export const MAX_PAGES = 200;
// The guard runs before each page is read, so it fires before page 201: a source with exactly 100,000 full pages also throws (accepted).
export function assertWithinPages(offset: number, pageSize: number, what: string): void {
  if (offset / pageSize >= MAX_PAGES) throw new Error(`Too many rows in ${what}.`);
}
