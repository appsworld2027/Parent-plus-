// L13 mount 2: the app's StudioDeps over the existing services. Reads: roster, ±30-day schedule, coach_persona (pack),
// idea history. Writes: save_session_plan (approved), the idea mark, and the roadmap approval on the device teaching path,
// then shared with families through the existing teaching-path publish (13.08, 13.10). Fictional data only before launch.
import { learnerTokens } from '../../coachpage';
import { loadChildNames } from '../../coachpage/service';
import type { AssetSnapshot } from '../../creative';
import { getPack } from '../../curriculum';
import { themeFor } from '../../identity';
import type { ScenarioClient } from '../../possibilities';
import { loadScheduleOverview } from '../../classes/service';
import { derivePersona, loadPersona, type PersonaClient, type PersonaInput } from '../../persona';
import { loadRoster } from '../../roster/service';
import { loadHolidays } from '../../holidays/rules';
import { loadIdeaHistory, saveIdeaState, savePlan } from '../../teaching';
import { approveRoadmapPath, shareRoadmapPath } from '../../teachingpath/bridge';
import { markShared } from '../../teachingpath/path';
import { loadPath, savePathLocal, type KV } from '../../teachingpath/store';
import type { StudioDeps } from './StudioMount';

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
      const [persona, ideas, holidays] = await Promise.all([loadPersona(client, userId, base), loadIdeaHistory(client, userId), loadHolidays(client, academy.id).catch(() => [])]);
      const derived = persona.persona ?? derivePersona(base);
      const primary = derived.primary;
      const learnersByBatch = activeLearnersByBatch(roster, new Intl.DateTimeFormat('en-CA', { timeZone: academy.timezone || 'Asia/Kolkata' }).format(at));
      return { coachId: userId, pack: getPack(primary), batches: roster.batches, sessions, history: ideas.ok ? ideas.history : [], now: at, timezone: academy.timezone || 'Asia/Kolkata',
        packOf: derived.batchExpertise, theme: themeFor(persona.persona), learnersByBatch, holidays: holidays.map(h => ({ on_date: h.on_date, name: h.name })) };
    },
    scenarios: client as unknown as ScenarioClient,
    savePlan: plan => savePlan(client, plan, 'approved'),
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
type MinePage = { status?: unknown; token?: unknown; published?: unknown } | null | undefined;
type Published = { activity?: unknown; about?: unknown; age_group?: unknown; area?: unknown; price_note?: unknown; version?: unknown };
const str = (v: unknown) => (typeof v === 'string' ? v : '');
// Follow-up (QA P145 LOW, L9/L5): coachName is the coach's current name; the published snapshot carries no name yet.
export function toAssetSnapshot(mine: MinePage, coachName: string, origin: string): AssetSnapshot | null {
  if (!mine || mine.status !== 'shared' || typeof mine.token !== 'string' || !mine.token) return null;
  const p = mine.published as Published | null | undefined;
  if (!p || typeof p !== 'object' || typeof p.version !== 'number') return null;
  const fee = str(p.price_note).trim();
  return { status: 'published', version: p.version, url: `${origin}/c/${mine.token}`, coachName, activity: str(p.activity), area: str(p.area),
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
    return { snapshot: toAssetSnapshot(mine, coachName, origin), learnerTokens: learnerTokens(names), theme: themeFor(persona.persona) };
  };
}
