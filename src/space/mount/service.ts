// L13 mount 2: the app's StudioDeps over the existing services. Reads: roster, ±30-day schedule, coach_persona (pack),
// idea history. Writes: save_session_plan (approved), the idea mark, and the roadmap approval on the device teaching path,
// then shared with families through the existing teaching-path publish (13.08, 13.10). Fictional data only before launch.
import { getPack } from '../../curriculum';
import { themeFor } from '../../identity';
import type { ScenarioClient } from '../../possibilities';
import { loadScheduleOverview } from '../../classes/service';
import { derivePersona, loadPersona, type PersonaClient, type PersonaInput } from '../../persona';
import { loadRoster } from '../../roster/service';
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
      const [persona, ideas] = await Promise.all([loadPersona(client, userId, base), loadIdeaHistory(client, userId)]);
      const derived = persona.persona ?? derivePersona(base);
      const primary = derived.primary;
      const learnersByBatch = activeLearnersByBatch(roster, new Intl.DateTimeFormat('en-CA', { timeZone: academy.timezone || 'Asia/Kolkata' }).format(at));
      return { coachId: userId, pack: getPack(primary), batches: roster.batches, sessions, history: ideas.ok ? ideas.history : [], now: at, timezone: academy.timezone || 'Asia/Kolkata',
        packOf: derived.batchExpertise, theme: themeFor(persona.persona), learnersByBatch };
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
