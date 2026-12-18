// Coach Plus slice A: quick start. One short form creates a batch, its children and today's class, then opens attendance.
// Pure rules + a resumable runner (stable ids make a retry safe: nothing is created twice).
export const MAX_QUICK_CHILDREN = 12;
export type QuickInput = { batchName: string; startTime: string; childText: string; existingClassNames?: string[] };
export type Parsed = { names: string[]; error: string | null; warnings: string[] };
// Same names are all kept (two real children can share a first name) and the coach is warned; nothing is merged (S-03).
export function parseChildNames(text: string): Parsed {
  const seen = new Set<string>(); const warned = new Set<string>(); const names: string[] = []; const warnings: string[] = [];
  for (const raw of text.split(/\n/)) {
    const n = raw.trim().replace(/\s+/g, ' '); if (!n) continue;
    if (n.length > 100) return { names: [], error: 'Each child name must be 100 characters or fewer.', warnings: [] };
    const key = n.normalize('NFKC').toLowerCase();
    if (seen.has(key) && !warned.has(key)) { warned.add(key); warnings.push(`Two children are called "${names.find(x => x.normalize('NFKC').toLowerCase() === key)}". Both are added and never merged; tell them apart later.`); }
    seen.add(key); names.push(n);
  }
  if (names.length > MAX_QUICK_CHILDREN) return { names: [], error: `Add up to ${MAX_QUICK_CHILDREN} children now; you can add more later.`, warnings: [] };
  return { names, error: null, warnings };
}
export function validateQuickStart(i: QuickInput): string | null {
  if (!i.batchName.trim() || i.batchName.trim().length > 100) return 'Enter a class name, up to 100 characters.';
  if ((i.existingClassNames ?? []).some(n => n.trim().toLowerCase() === i.batchName.trim().toLowerCase())) return DUPLICATE_CLASS_NAME;
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(i.startTime.trim());
  if (!m) return 'Enter the start time as hours and minutes, for example 16:30.';
  if (Number(m[1]) > 22) return 'Start the class before 23:00 so it ends the same day.';
  const p = parseChildNames(i.childText); if (p.error) return p.error;
  if (!p.names.length) return 'Add at least one child so you can mark attendance.';
  return null;
}
// FB18-E: the class length the coach already gave at setup is reused (minutes); nothing valid means one hour. Never asked twice.
export const DEFAULT_CLASS_MINUTES = 60;
export function endTime(start: string, lengthMin: number = DEFAULT_CLASS_MINUTES) {
  const len = Number.isFinite(lengthMin) && lengthMin > 0 ? Math.round(lengthMin) : DEFAULT_CLASS_MINUTES;
  const [h, m] = start.trim().split(':').map(Number); const total = h * 60 + m + len;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
// FB18-E flow: set up the class, add its students, then plan sessions. No suggested session before students exist.
export const CLASS_SETUP_ORDER = ['class', 'students', 'sessions'] as const;
export const padTime = (t: string) => { const [h, m] = t.trim().split(':'); return `${h.padStart(2, '0')}:${m}`; };

export type Deps = {
  saveBatch: (id: string, name: string) => Promise<void>;
  saveChild: (id: string, name: string, batchId: string) => Promise<void>;
  saveClass: (id: string, batchId: string, startTime: string, endTime: string) => Promise<void>;
};
export type Plan = { batchId: string; classId: string; childIds: string[]; names: string[]; batchName: string; startTime: string };
export type RunResult = { done: Set<string>; failed: string | null; error?: unknown };
// Runs in order batch -> children -> class. `done` carries over so a retry continues where it stopped.
export async function runQuickStart(plan: Plan, deps: Deps, done: Set<string> = new Set(), classLengthMin?: number): Promise<RunResult> {
  let error: unknown;
  const step = async (key: string, fn: () => Promise<void>) => { if (done.has(key)) return true; try { await fn(); done.add(key); return true; } catch (e) { error = e; return false; } };
  // QA-DEF-2401: a refused batch (for example the same name saved from another tab) stops here: no child or class is saved.
  if (!await step('batch', () => deps.saveBatch(plan.batchId, plan.batchName))) return { done, failed: 'batch', error };
  for (let i = 0; i < plan.names.length; i++) if (!await step(`child:${i}`, () => deps.saveChild(plan.childIds[i], plan.names[i], plan.batchId))) return { done, failed: `child:${i}`, error };
  if (!await step('class', () => deps.saveClass(plan.classId, plan.batchId, padTime(plan.startTime), endTime(padTime(plan.startTime), classLengthMin)))) return { done, failed: 'class', error };
  return { done, failed: null };
}
export const DUPLICATE_CLASS_NAME = 'A class with this name already exists.';
export const failureMessage = (failed: string) => failed === 'batch' ? 'The class could not be created.' : failed === 'class' ? 'Your children were added, but today’s class could not be scheduled.' : 'Some children could not be added.';
// The server refuses a second ACTIVE batch with the same name (23505, candidate 202612061400). Retrying would not help, so no "tap again".
export function quickStartFailure(r: RunResult): string {
  const code = typeof r.error === 'object' && r.error && 'code' in r.error ? String((r.error as { code: unknown }).code) : '';
  if (r.failed === 'batch' && code === '23505') return DUPLICATE_CLASS_NAME;
  return `${failureMessage(r.failed ?? 'batch')} Nothing is lost; tap again to continue.`;
}
// Quick start shows only for a coach with no children and no batches, once loading has finished without an error.
export const shouldOfferQuickStart = (s: { loading: boolean; error: boolean; students: number; batches: number }) => !s.loading && !s.error && s.students === 0 && s.batches === 0;

const nameKey = (n: string) => n.normalize('NFKC').toLowerCase();
// Reuses every id already minted for this academy's quick start (batch, class, and each child by name), so an edit after a failure never creates a second copy.
export function nextPlan(prev: Plan | null, i: { batchName: string; startTime: string; names: string[] }, newId: () => string): Plan {
  // Ids are matched by name and occurrence, so two children with the same name keep two different ids across a retry.
  const occ = (list: string[], k: number) => `${nameKey(list[k])}#${list.slice(0, k).filter(x => nameKey(x) === nameKey(list[k])).length}`;
  const known = new Map<string, string>(); prev?.names.forEach((_, k) => known.set(occ(prev.names, k), prev.childIds[k]));
  return { batchId: prev?.batchId ?? newId(), classId: prev?.classId ?? newId(), names: i.names, childIds: i.names.map((_, k) => known.get(occ(i.names, k)) ?? newId()), batchName: i.batchName.trim(), startTime: i.startTime.trim() };
}
// Unfinished quick starts survive leaving and returning to Today (in memory for this app session; not across a restart).
const pending = new Map<string, { plan: Plan; done: Set<string> }>();
export const pendingStore = { get: (k: string) => pending.get(k), set: (k: string, v: { plan: Plan; done: Set<string> }) => { pending.set(k, v); }, clear: (k: string) => { pending.delete(k); } };
