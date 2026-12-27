// L13 mount 2: the app's StudioDeps over the existing services. Reads: roster, ±30-day schedule, coach_persona (pack),
// idea history. Writes: save_session_plan (approved), the idea mark, and the roadmap approval on the device teaching path,
// then shared with families through the existing teaching-path publish (13.08, 13.10). Fictional data only before launch.
import { loadChildNames } from '../../coachpage/service';
import { ownAddress } from '../../coachpage/editorService';
import { linkOf } from '../../coachpage/pageV2';
import type { AssetSnapshot } from '../../creative';
import type { ClassSession } from '../../classes/model';
import { getPack, loadPack } from '../../curriculum';
import { resolveLanguage, themeFor } from '../../identity';
import type { ScenarioClient } from '../../possibilities';
import { loadScheduleOverview } from '../../classes/service';
import { derivePersona, loadPersona, type PersonaClient, type PersonaInput } from '../../persona';
import { loadRoster } from '../../roster/service';
import { loadHolidays } from '../../holidays/rules';
import { loadIdeaHistory, loadLastApprovedPlans, loadSavedIdeas, loadSessionPlan, reuseSavedPlan, saveIdeaState, savePlan } from '../../teaching';
import { approveRoadmapPath, shareRoadmapPath } from '../../teachingpath/bridge';
import { markShared } from '../../teachingpath/path';
import { loadPath, savePathLocal, type KV } from '../../teachingpath/store';
import type { StudioDeps } from './StudioMount';
import { supabase } from '../../auth/client';
import type { ReminderSyncClient } from '../../classes/coachReminderSync';

// Active learners per batch on `day` (YYYY-MM-DD): enrolment open that day, learner not archived (simulator setup, 7.01).
export function activeLearnersByBatch(roster: { students: { id: string; archived_at: string | null }[]; enrolments: { student_id: string; batch_id: string; starts_on: string; ends_on: string | null }[] }, day: string): Record<string, number> {
  const active = new Set(roster.students.filter(x => !x.archived_at).map(x => x.id));
  const out: Record<string, number> = {};
  for (const e of roster.enrolments) if (active.has(e.student_id) && e.starts_on <= day && (!e.ends_on || e.ends_on >= day)) out[e.batch_id] = (out[e.batch_id] ?? 0) + 1;
  return out;
}

export function studioDepsFor({ client, userId, academy, coachName, role, kv, now = () => new Date() }: {
  client: PersonaClient; userId: string; academy: { id: string; timezone?: string | null }; coachName: string;
  role: NonNullable<PersonaInput['role']>; kv: KV; now?: () => Date;
}): StudioDeps {
  return {
    async load() {
      const at = now();
      const [roster, sessions] = await Promise.all([loadRoster(academy.id), loadScheduleOverview(academy.id, at.toISOString())]);
      const base = { profileName: coachName, batches: roster.batches, role };
      // VIS-07: the coach's own holidays are skipped in the roadmap; a failed holiday read never blocks the studio.
      const [persona, ideas, holidays] = await Promise.all([loadPersona(client, userId, base), loadIdeaHistory(client, userId), loadHolidays(client, academy.id).then(h => ({ h, failed: false }), () => ({ h: [] as { on_date: string; name: string }[], failed: true }))]);
      const derived = persona.persona ?? derivePersona(base);
      const primary = derived.primary;
      // 12.02: a later pack (chess, maths, ...) loads on demand; load the coach's own packs before the studios call getPack,
      // else a coach of a later subject would see general content. A failed load falls back inside loadPack (never throws).
      await Promise.all([...new Set([primary, ...Object.values(derived.batchExpertise)])].map(code => loadPack(code)));
      // 11.12: the last approved plan of each batch; advisory, so a failed read leaves the studio without the "follows" line.
      const last = await loadLastApprovedPlans(client as unknown as { from: (t: string) => unknown }, roster.batches.map(b => b.id));
      const learnersByBatch = activeLearnersByBatch(roster, new Intl.DateTimeFormat('en-CA', { timeZone: academy.timezone || 'Asia/Kolkata' }).format(at));
      return { coachId: userId, pack: getPack(primary), batches: roster.batches, sessions, history: ideas.ok ? ideas.history : [], now: at, timezone: academy.timezone || 'Asia/Kolkata',
        packOf: derived.batchExpertise, lastApproved: last.byBatch, theme: themeFor(persona.persona), learnersByBatch, holidays: holidays.h.map(h => ({ on_date: h.on_date, name: h.name })), ...(holidays.failed ? { holidaysUnavailable: true } : {}) };
    },
    scenarios: client as unknown as ScenarioClient,
    loadOverview: overviewLoaderFor({ client, academy: academy.id, timezone: academy.timezone || 'Asia/Kolkata', now }),
    savePlan: plan => savePlan(client, plan, 'approved'),
    loadSavedIdeas: page => loadSavedIdeas(client as unknown as Parameters<typeof loadSavedIdeas>[0], userId, page),
    async loadApprovedPlan(sessionId) {
      const r = await loadSessionPlan(client as unknown as { from: (t: string) => unknown }, sessionId);
      return r.ok && r.saved?.status === 'approved' ? { id: r.saved.id, plan: r.saved.plan } : null;
    },
    reusePlan: (sourceId, target) => reuseSavedPlan(client as unknown as Parameters<typeof reuseSavedPlan>[0], sourceId, target),
    markIdea: (id, state, date) => saveIdeaState(client, id, state, date),
    async approveRoadmap(roadmap, pack) {
      try {
        const current = await loadPath(kv, academy.id, roadmap.batchId);
        const { path } = approveRoadmapPath(current, roadmap, pack, now());
        await savePathLocal(kv, academy.id, path);
        const shared = await shareRoadmapPath(client, path);
        if (!shared.ok) return { ok: false, error: 'Approved on this device, but not shared with families yet. Try again.' };
        const v = path.versions[path.versions.length - 1];
        if (v) await savePathLocal(kv, academy.id, markShared(path, v.version)); // shared only after the database accepted it (B3)
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not approve. Try again.' };
      }
    },
  };
}

// L13 mount 4: the asset engine's input from the owner's get_my_coach_page result. Only the PUBLISHED snapshot of a shared
// page with a link renders; the draft values are never used. Anything else → null (the studio says to publish first).
type MinePage = { status?: unknown; token?: unknown; published?: unknown; address_made?: unknown } | null | undefined;
type Published = { activity?: unknown; about?: unknown; age_group?: unknown; area?: unknown; price_note?: unknown; version?: unknown; slug?: unknown };
const str = (v: unknown) => (typeof v === 'string' ? v : '');
// Follow-up (QA P145 LOW, L9/L5): coachName is the coach's current name; the published snapshot carries no name yet.
export function toAssetSnapshot(mine: MinePage, coachName: string, origin: string, /** The children's: an address that names one is closed. */ names: string[] = []): AssetSnapshot | null {
  if (!mine || mine.status !== 'shared' || typeof mine.token !== 'string' || !mine.token) return null;
  const p = mine.published as Published | null | undefined;
  if (!p || typeof p !== 'object' || typeof p.version !== 'number') return null;
  const fee = str(p.price_note).trim();
  const own = ownAddress(mine);
  return { status: 'published', version: p.version, url: linkOf(origin, str(p.slug), mine.token, names, own), ...(own && { ownAddress: own }), coachName, activity: str(p.activity), area: str(p.area),
    ageGroup: str(p.age_group), about: str(p.about), timings: [], ...(fee ? { feeText: fee } : {}) };
}

// Loader for AssetHost: the published snapshot, the roster's learner-name tokens (the engine refuses images that name a
// child) and the coach's theme. A failed roster read fails the whole load (the studio never runs without the guard list).
export function assetLoaderFor({ client, userId, coachName, origin }: { client: PersonaClient; userId: string; coachName: string; origin: string }) {
  return async () => {
    const [mine, names, persona] = await Promise.all([
      client.rpc('get_my_coach_page').then(r => { if (r.error) throw new Error('page'); return r.data as MinePage; }),
      loadChildNames(),
      loadPersona(client, userId, { batches: [] }),
    ]);
    return { snapshot: toAssetSnapshot(mine, coachName, origin, names), learnerTokens: names, theme: themeFor(persona.persona), language: resolveLanguage(persona.persona?.language) };
  };
}

// L13 mount 6a: what L12's CoachingOverview needs, owner-scoped by academy (RLS also scopes every table). Milestones count
// every class ever taught, so all past classes are read (paged, capped). Late counts as present. Voided invoices are left
// out; an invoice is paid when nothing is left to pay. Any failed read fails the whole load (the screen says so).
type Q = { select(c: string): Q; eq(c: string, v: unknown): Q; lte(c: string, v: string): Q; in(c: string, v: unknown[]): Q; is(c: string, v: null): Q;
  order(c: string, o?: object): Q; range(a: number, b: number): PromiseLike<{ data: unknown; error: unknown }> } & PromiseLike<{ data: unknown; error: unknown }>;
const PAGE = 1000, MAX_ROWS = 10000;
async function rows<T>(build: () => Q): Promise<T[]> {
  const out: T[] = [];
  for (let at = 0; at < MAX_ROWS; at += PAGE) {
    const r = await build().range(at, at + PAGE - 1);
    if (r.error || !Array.isArray(r.data)) throw new Error('overview read failed');
    out.push(...(r.data as T[]));
    if (r.data.length < PAGE) break;
  }
  return out;
}
type Summary = { history: ClassSession[]; attendance: { date: string; present: number; marked: number }[]; enrolments: { starts_on: string; ends_on: string | null }[];
  fees: { due_on: string; paid: boolean }[]; parentConnections: { connected_at: string }[] };
const isSummary = (v: unknown): v is Summary => !!v && typeof v === 'object' && ['history', 'attendance', 'enrolments', 'fees', 'parentConnections'].every(k => Array.isArray((v as Record<string, unknown>)[k]));
// 5.08: ONE call (public.coach_overview_summary, candidate 202612151970; RLS-scoped to the owner) returns the same shapes. While the function is
// not applied (PGRST202 / 42883, or no rpc) the paged reads below run instead; any other error or a malformed result fails the load.
export function overviewLoaderFor({ client, academy, timezone, now = () => new Date() }: { client: { from: (t: string) => unknown; rpc?: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> }; academy: string; timezone: string; now?: () => Date }) {
  const from = (t: string) => client.from(t) as Q;
  const paged = loadPaged(from, academy, timezone, now);
  return async (): Promise<Summary> => {
    const r = client.rpc ? await client.rpc('coach_overview_summary', { p_academy: academy, p_tz: timezone, p_now: now().toISOString() }) : null;
    if (!r) return paged();
    if (r.error) {
      const code = (r.error as { code?: string }).code;
      if (code === 'PGRST202' || code === '42883') return paged();
      throw new Error('overview read failed');
    }
    if (r.data == null) return paged();
    if (!isSummary(r.data)) throw new Error('overview read failed');
    return r.data;
  };
}
function loadPaged(from: (t: string) => Q, academy: string, timezone: string, now: () => Date) {
  const dayOf = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso));
  return async (): Promise<Summary> => {
    const at = now().toISOString();
    const [history, enrolments, fees, links] = await Promise.all([
      rows<ClassSession>(() => from('class_sessions').select('id,batch_id,starts_at,ends_at,room,status,attendance_revision').eq('academy_id', academy).lte('starts_at', at).order('starts_at')),
      rows<{ starts_on: string; ends_on: string | null }>(() => from('enrolments').select('starts_on,ends_on').eq('academy_id', academy).order('id')),
      rows<{ due_on: string; balance_paise: number; voided_at: string | null }>(() => from('fee_invoice_balances').select('due_on,balance_paise,voided_at').eq('academy_id', academy).order('due_on')),
      rows<{ linked_at: string }>(() => from('parent_coach_links').select('linked_at').eq('academy_id', academy).eq('active', true).order('linked_at')),
    ]);
    const past = history.filter(h => h.status !== 'cancelled');
    const dateOf = new Map(past.map(h => [h.id, dayOf(h.starts_at)]));
    const marks: { session_id: string; status: string }[] = [];
    const ids = [...dateOf.keys()];
    for (let i = 0; i < ids.length; i += 100) marks.push(...await rows<{ session_id: string; status: string }>(() => from('attendance').select('session_id,status').eq('academy_id', academy).in('session_id', ids.slice(i, i + 100)).order('session_id')));
    const bySession = new Map<string, { date: string; present: number; marked: number }>();
    for (const m of marks) {
      const date = dateOf.get(m.session_id); if (!date) continue;
      const row = bySession.get(m.session_id) ?? { date, present: 0, marked: 0 };
      row.marked += 1; if (m.status === 'present' || m.status === 'late') row.present += 1;
      bySession.set(m.session_id, row);
    }
    return {
      history: past,
      attendance: [...bySession.values()].sort((a, b) => a.date.localeCompare(b.date)),
      enrolments: enrolments.map(e => ({ starts_on: e.starts_on, ends_on: e.ends_on ?? null })),
      fees: fees.filter(f => !f.voided_at).map(f => ({ due_on: f.due_on, paid: Number(f.balance_paise) <= 0 })),
      parentConnections: links.map(l => ({ connected_at: l.linked_at })),
    };
  };
}

// 15.07: the server opt-in client for RemindersHost (null when the app is not configured: device-only, fail closed).
export const reminderSyncClient = (): ReminderSyncClient | null => (supabase as unknown as ReminderSyncClient | null) ?? null;
