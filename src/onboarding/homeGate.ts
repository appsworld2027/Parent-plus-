// ONB W3b (R15, A11): the Home gate. Home opens only when the coach has at least one own class, or one own student, or a batch assigned
// in an academy they joined. Pure over injected deps (no I/O here); `liveGateDeps` binds the real client.
// Order: staff in someone else's academy are ready at once (their batches are assigned by that academy) -> server step 'done' -> RPC coach_home_ready ->
// roster fallback (any RPC error, including a bare 400, a missing function or a non-boolean answer) -> fail open to Home if both fail,
// so a network blip never traps an existing coach (DECISIONS, 21 Dec).
export type OnboardingStep = 'profile' | 'academy' | 'launchpad' | 'done';
type Row = { archived_at: string | null };
export type GateRoster = { batches: Row[]; students: Row[] };
export type GateDeps = {
  role?: 'owner' | 'admin' | 'coach' | string;
  /** coach_onboarding_get: 'done' means the gate was passed once; it is never asked again (archiving every class later must not trap the coach). */
  serverStep?: () => Promise<unknown>;
  rpcReady: () => Promise<{ data: unknown; error: unknown }>;
  roster: () => Promise<GateRoster>;
};
export type GateResult = { ready: boolean; source: 'staff' | 'server-done' | 'rpc' | 'roster' | 'open-on-failure' };

export function rosterHasContent(r: GateRoster): boolean {
  return r.batches.some(b => !b.archived_at) || r.students.some(s => !s.archived_at);
}
export async function checkHomeGate(d: GateDeps): Promise<GateResult> {
  if (d.role === 'coach' || d.role === 'admin') return { ready: true, source: 'staff' };
  try { if (d.serverStep && (await d.serverStep()) === 'done') return { ready: true, source: 'server-done' }; } catch { /* no server step: use the data */ }
  try {
    const r = await d.rpcReady();
    if (!r.error && typeof r.data === 'boolean') return { ready: r.data, source: 'rpc' };
  } catch { /* fall through to the roster */ }
  try { return { ready: rosterHasContent(await d.roster()), source: 'roster' }; } catch { return { ready: true, source: 'open-on-failure' }; }
}
type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
/** Name your academy was finished a moment ago in this app, so step 3 is next: nobody has to be asked, however slow the line is (QA-DEF-13504). True once, and only for that coach. */
let stepThreeFor = '';
/** Only Name your academy says this: the Home gate also saves 'launchpad' for every coach whose setup is unfinished. */
export function noteStepThree(user: string): void { stepThreeFor = user; }
export function takeStepThree(user: string): boolean { const next = !!user && stepThreeFor === user; stepThreeFor = ''; return next; }
/** Saves where the coach is on the server so another device resumes. Best effort: a missing function or no network never blocks the screen. */
export async function setOnboardingStep(rpc: Rpc, step: OnboardingStep): Promise<void> {
  try { await rpc('coach_onboarding_set', { p_step: step }); } catch { /* the Home gate (own data) still decides */ }
}

// The subject word picked in Step 1, kept on this device so Step 3's preview can use it when the profile row cannot be read. Best effort; never holds anything but a subject label.
export const SUBJECT_KEY = 'pp.onb.subject.v1';
type KV = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void> };
export async function rememberSubject(store: KV, label: string): Promise<void> { try { if (label.trim()) await store.setItem(SUBJECT_KEY, label.trim().slice(0, 40)); } catch { /* the preview falls back to the profile or a placeholder */ } }
export async function recallSubject(store: KV): Promise<string> { try { return ((await store.getItem(SUBJECT_KEY)) ?? '').slice(0, 40); } catch { return ''; } }
