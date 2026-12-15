// L13 mount 2: the app's StudioDeps over the existing services. Reads: roster, ±30-day schedule, coach_persona (pack),
// idea history. Writes: save_session_plan (approved), the idea mark, and the roadmap approval on the device teaching path,
// then shared with families through the existing teaching-path publish (13.08, 13.10). Fictional data only before launch.
import { getPack } from '../../curriculum';
import { loadScheduleOverview } from '../../classes/service';
import { derivePersona, loadPersona, type PersonaClient, type PersonaInput } from '../../persona';
import { loadRoster } from '../../roster/service';
import { loadHolidays } from '../../holidays/rules';
import { loadIdeaHistory, saveIdeaState, savePlan } from '../../teaching';
import { approveRoadmapPath, shareRoadmapPath } from '../../teachingpath/bridge';
import { markShared } from '../../teachingpath/path';
import { loadPath, savePathLocal, type KV } from '../../teachingpath/store';
import type { StudioDeps } from './StudioMount';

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
      return { coachId: userId, pack: getPack(primary), batches: roster.batches, sessions, history: ideas.ok ? ideas.history : [], now: at, timezone: academy.timezone || 'Asia/Kolkata',
        packOf: derived.batchExpertise, holidays: holidays.map(h => ({ on_date: h.on_date, name: h.name })) };
    },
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
