// The live side of V6 W2: the existing roster, class, holiday, page and scan services, plus week-voice. The rules are in week.ts and save.ts.
import { supabase } from '../../auth/client';
import { saveClass } from '../../classes/service';
import { addBatchStudents, loadRoster, saveBatch } from '../../roster/service';
import { loadHolidayDates } from '../../holidays/rules';
import { lastScan, scanRoster } from '../../onboarding/service';
import { loadMyPage, type MyPage } from '../../coachpage/service';
import { validatePage, type PageValues } from '../../coachpage/page';
import { normalizeVoiceMime, type RecordedAudio } from '../../voice/service';
import type { SaveDeps } from './save';
import { topUpWeek, type TopUpDeps } from './topUp';
import type { Sitting } from './week';

const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };

export function liveSaveDeps(academy: string, timezone: string): SaveDeps {
  return {
    now: () => new Date(),
    async batches() {
      const r = await client().from('batches').select('id,name,archived_at').eq('academy_id', academy);
      if (r.error) throw r.error; return r.data ?? [];
    },
    async sessionsFrom(iso) {
      const r = await client().from('class_sessions').select('id,batch_id,starts_at,ends_at,status').eq('academy_id', academy).gte('starts_at', iso).order('starts_at').range(0, 999);
      if (r.error) throw r.error; return r.data ?? [];
    },
    holidays: () => loadHolidayDates(client() as never, academy),
    saveBatch: (id, name) => saveBatch(academy, { id, name, room: '', fee: '' }),
    saveClass: draft => saveClass(academy, draft, timezone),
    async ungrouped() {
      const roster = await loadRoster(academy);
      return roster.enrolments.length ? [] : roster.students.filter(s => !s.archived_at).map(s => s.id);
    },
    async enrol(batch, students) { await addBatchStudents(academy, batch, students); },
  };
}

/** V6 "tell us once": keeps the weekly classes eight weeks ahead. Quiet: a failure is tried again at the next opening. */
export async function keepWeekAhead(academy: string, timezone: string, unfinished: readonly Sitting[] = []): Promise<void> {
  const live = liveSaveDeps(academy, timezone);
  const deps: TopUpDeps = {
    ...live,
    async sessionsBetween(iso) {
      const all: Awaited<ReturnType<TopUpDeps['sessionsBetween']>> = [];
      for (let from = 0; ; from += 1000) {
        const r = await client().from('class_sessions').select('id,batch_id,starts_at,ends_at,room').eq('academy_id', academy).gte('starts_at', iso).order('starts_at').order('id').range(from, from + 999);
        if (r.error) throw r.error; all.push(...(r.data ?? []));
        if ((r.data ?? []).length < 1000) return all;
      }
    },
  };
  try { await topUpWeek(academy, timezone, deps, unfinished); } catch { /* offline or refused: nothing is lost, the next opening tries again */ }
}

/** The words in a photo or a recording, or the plain reason there are none. */
export type Heard = { words: string; problem?: undefined } | { problem: 'empty' | 'unavailable' | 'limit' | 'month' | 'offline' };
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const heard = (words: string): Heard => (words.trim() ? { words } : { problem: 'empty' });

const PAUSE_MS = 10_250, usedUp = new Map<string, string>(), pause = (ms: number) => new Promise<void>(ok => { setTimeout(ok, ms); }), utcDay = () => new Date().toISOString().slice(0, 10);
/** The photo goes to the existing register reader, which keeps no copy; only the lines it read are used. The sheet that showed it lets it go.
 *  The reader takes no photo for ten seconds after the last, and says so with the same word as for the day's limit: those seconds are waited out, and only what is refused after them is the day's limit (QA-DEF-14984).
 *  `still`: false once the coach has closed the sheet or gone another way; then the photo is not sent. */
export async function seePhoto(academy: string, uri: string, still: () => boolean = () => true): Promise<Heard> {
  const rest = (lastScan.get(academy) ?? -PAUSE_MS) + PAUSE_MS - Date.now(); if (rest > 0) await pause(Math.min(rest, PAUSE_MS));
  for (let again = false; ; again = true) {
    if (!still()) return { problem: 'unavailable' }; if (offline()) return { problem: 'offline' };
    try { return heard((await scanRoster(academy, uri)).rawLines.join('\n')); }
    catch (e) {
      const { code = '', message = '' } = e as { code?: string; message?: string }; if (code === 'LIMIT_MONTH') return { problem: 'month' };
      if (code !== 'LIMIT') return { problem: /readable|JPEG/i.test(message) ? 'empty' : 'unavailable' };
      if (again) usedUp.set(academy, utcDay()); if (usedUp.get(academy) === utcDay()) return { problem: 'limit' };
      await pause(PAUSE_MS); // a photo this page knows nothing of may have gone just before: another phone, or before a reload
    }
  }
}
export async function hearVoice(academy: string, audio: RecordedAudio): Promise<Heard> {
  if (offline()) return { problem: 'offline' };
  const mime = normalizeVoiceMime(audio.mime); if (!mime) return { problem: 'unavailable' };
  try {
    const body = new FormData(); body.append('academy', academy); body.append('audio', new Blob([audio.blob], { type: mime }), 'week');
    const r = await client().functions.invoke('week-voice', { body, timeout: 60000 });
    if (r.error) {
      let code = ''; try { code = (await r.error.context?.json())?.code ?? ''; } catch { /* no body */ }
      return { problem: code === 'NO_SPEECH' ? 'empty' : code === 'LIMIT_MONTH' ? 'month' : code.startsWith('LIMIT') ? 'limit' : 'unavailable' };
    }
    return heard(String((r.data as { transcript?: unknown })?.transcript ?? ''));
  } catch { return { problem: 'unavailable' }; }
}

/** The coach's private page draft: library wording and the subject's name. A page that already holds anything is left as it is. */
export async function ensurePage(activity: string, about: string): Promise<MyPage> {
  const mine = await loadMyPage();
  if (mine.status === 'shared' || Object.values(mine.values).some(v => String(v ?? '').trim())) return mine;
  const values: PageValues = { activity, about, age_group: '', area: '', price_note: '' };
  const errors = validatePage(values, []);
  for (const k of ['activity', 'about'] as const) if (errors[k]) values[k] = '';
  const args = { p_activity: values.activity, p_about: values.about, p_age_group: '', p_area: '', p_price_note: '' };
  const atomic = await client().rpc('ensure_coach_page_draft', args);
  if (atomic.error) {
    if (!['PGRST202', '42883'].includes(String(atomic.error.code))) throw atomic.error;
    const saved = await client().rpc('save_coach_page', args); if (saved.error) throw saved.error;
  }
  return loadMyPage();
}

export type CoachFacts = { name: string; callName: string };
export async function loadCoachFacts(): Promise<CoachFacts & { gender: string; expertise: string[] }> {
  const user = (await client().auth.getSession()).data.session?.user.id ?? '';
  const [profile, extra, own] = await Promise.all([
    client().from('coach_profile').select('gender,expertise').eq('user_id', user).maybeSingle(),
    client().from('coach_profile').select('call_name').eq('user_id', user).maybeSingle(),
    client().from('profiles').select('display_name').eq('id', user).maybeSingle(),
  ]);
  // A coach who cannot be read is an error to try again, never an unnamed "Coach" on a page (P280 R2-5).
  for (const r of [profile, extra, own]) if (r.error) throw r.error;
  const p = (profile.data ?? {}) as { gender?: string; expertise?: string[] };
  return { gender: p.gender ?? '', expertise: p.expertise ?? [], name: String((own.data as { display_name?: string } | null)?.display_name ?? '').trim(),
    callName: String((extra.data as { call_name?: string } | null)?.call_name ?? '').trim() };
}
