import { assertWithinPages } from '../shared/paging';
import { supabase } from '../auth/client';
import { diagnostics } from '../diagnostics';
import { shipped, type Words } from '../library';
import { loadStaffBatches } from '../staff/staffBatches';
import type { BatchDraft, Roster, StudentDraft } from './model';
import { parseBatchFee } from './model';
import type { Pause } from './pauses';

export function rosterFailure(error: unknown, fallback: string, t: Words = shipped) {
  const code = typeof error === 'object' && error && 'code' in error ? error.code : '';
  // QA-DEF-2401: saveBatch marks the server's one-active-name refusal; other 23505s keep the fallback.
  const duplicate = typeof error === 'object' && error && 'duplicateBatchName' in error;
  const message = duplicate ? 'A class with this name already exists.' : ['42703', '42883', 'PGRST202', 'PGRST204'].includes(String(code))
    ? t('enrolment.not-ready-on-server') : fallback;
  let reference = 'unavailable';
  try { reference = diagnostics.record('ROSTER_FAILURE').reference; } catch { /* Preserve the original recovery path. */ }
  return t('enrolment.with-reference', { message, reference });
}
// All four reads must succeed before a load is accepted. These are parallel API
// requests, not one database snapshot; filters do not replace server ownership rules.
export async function loadRoster(academy: string): Promise<Roster> {
  if (!supabase) throw new Error('Client unavailable');
  async function rows(table: string, columns: string, primary = false) {
    const all: unknown[] = [];
    for (let offset = 0; ; offset += 500) {
      assertWithinPages(offset, 500, table);
      let query = supabase!.from(table).select(columns).eq('academy_id', academy).order('id').range(offset, offset + 499);
      if (primary) query = query.eq('is_primary', true);
      const result = await query;
      if (result.error) throw result.error;
      all.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) return all;
    }
  }
  // P247 (QA-DEF-6345): a Coach has no row policy on batches (the fee column): the Students screen read 0 batches for them. They read staff_batch_list.
  const coachBatches = await loadStaffBatches(academy);
  const [students, contacts, batches, enrolments, pauses] = await Promise.all([
    rows('students','id,name,age_years,archived_at,created_at,proficiency_level').catch(error => {if(['42703','PGRST204'].includes(String(error?.code)))return rows('students','id,name,age_years,archived_at,created_at');throw error;}), rows('student_contacts','student_id,name,email,phone',true),
    coachBatches ? Promise.resolve(coachBatches as unknown[]) : rows('batches','id,name,room,monthly_fee_paise,archived_at,instructor').catch(error => { if (['42703', 'PGRST204'].includes(String(error?.code))) return rows('batches', 'id,name,room,monthly_fee_paise,archived_at'); throw error; }), rows('enrolments','id,student_id,batch_id,starts_on,ends_on'),
    loadPauses(academy),
  ]);
  return { students, contacts, batches, enrolments, pauses } as Roster;
}
// Pauses are an optional overlay: if the table is not installed yet or the read fails, nothing shows as paused
// (the database still enforces every pause on attendance saves and invoices).
export async function loadPauses(academy: string): Promise<Pause[]> {
  if (!supabase) return [];
  try {
    const all: Pause[] = [];
    for (let offset = 0; ; offset += 500) {
      assertWithinPages(offset, 500, 'pauses');
      const result = await supabase.from('enrolment_pauses').select('id,enrolment_id,paused_from,paused_until,cancelled_at').eq('academy_id', academy).is('cancelled_at', null).order('id').range(offset, offset + 499);
      if (result.error) return [];
      all.push(...((result.data ?? []) as Pause[]));
      if ((result.data?.length ?? 0) < 500) return all;
    }
  } catch { return []; }
}
export async function pauseEnrolment(student: string, batch: string, from: string | null, until: string | null): Promise<string> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('pause_enrolment', { target_student: student, target_batch: batch, from_day: from, until_day: until });
  if (result.error) throw result.error;
  return typeof result.data === 'string' ? result.data : '';
}
export async function resumeEnrolment(student: string, batch: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('resume_enrolment', { target_student: student, target_batch: batch });
  if (result.error) throw result.error;
}
// Migration 002 is required: one trusted transaction saves the student, primary
// contact and added enrolments. Do not replace this with three independent writes.
export async function saveStudent(academy: string, draft: StudentDraft) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('save_student_profile', {
    target_academy: academy, target_student: draft.id, student_name: draft.name.trim(),
    age_years: draft.age ? Number(draft.age) : null, guardian_name: draft.guardian.trim(),
    guardian_email: draft.email.trim(), guardian_phone: draft.phone.trim(), batch_ids: [...new Set(draft.batches)], student_level: draft.proficiency ?? 'unassessed',
  });
  if (result.error) throw result.error;
}
// Batch writes use ordinary table privileges/RLS; unlike the multi-record student
// save, one upsert is enough. Amounts cross the API boundary as integer paise.
export async function saveBatch(academy: string, draft: BatchDraft) {
  if (!supabase) throw new Error('Client unavailable');
  const amount = parseBatchFee(draft.fee);
  if (amount === null) throw new Error('Invalid fee');
  const instructor = (draft.instructor ?? '').trim();
  // The instructor column is sent only when it matters, so a database without the P5 update keeps working for everything else.
  const result = await supabase.from('batches').upsert({ id: draft.id, academy_id: academy, name: draft.name.trim(), room: draft.room.trim(), monthly_fee_paise: amount, ...(instructor || draft.instructorWas ? { instructor } : {}) }, { onConflict: 'id' });
  // An active batch with the same name exists (server guard 202612061400, also across two tabs): keep code 23505 for callers.
  if (result.error?.code === '23505') throw Object.assign(new Error('A class with this name already exists.'), { code: '23505', duplicateBatchName: true });
  if (result.error) throw result.error;
}
// Archive retains attendance/financial history; it is not account/privacy deletion.
export async function archiveStudent(id: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('archive_student', { target_student: id });
  if (result.error) throw result.error;
}

export async function addBatchStudents(academy: string, batch: string, students: string[]) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('add_batch_students', { target_academy: academy, target_batch: batch, student_ids: [...new Set(students)] });
  if (result.error) throw result.error;
}

// P5-3 / P5-4: restore, archive and leave-one-batch (additive database functions; see supabase/candidates/202611290034_coach_plus_p5.sql).
export async function restoreStudent(id: string): Promise<number> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('restore_student', { target_student: id });
  if (result.error) throw result.error;
  return Number(result.data ?? 0);
}
export async function archiveBatch(id: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('archive_batch', { target_batch: id });
  if (result.error) throw result.error;
}
export async function restoreBatch(id: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('restore_batch', { target_batch: id });
  if (result.error) throw result.error;
}
export async function endEnrolment(student: string, batch: string, endDate: string | null) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('end_enrolment', { target_student: student, target_batch: batch, end_date: endDate });
  if (result.error) throw result.error;
}

// Optional signals for the Students rows (attendance %, last update, fee overdue).
// Read-only, paged; the caller treats any failure as "rows without signals".
export async function loadStudentSignals(academy: string, today: string) {
  if (!supabase) throw new Error('Client unavailable');
  async function paged<T>(table: string, columns: string, tweak: (q: any) => any = q => q): Promise<T[]> {
    const all: T[] = [];
    for (let offset = 0; ; offset += 500) {
      assertWithinPages(offset, 500, table);
      const result = await tweak(supabase!.from(table).select(columns).eq('academy_id', academy)).order(columns.split(',')[0]).order(columns.split(',')[1]).range(offset, offset + 499);
      if (result.error) throw result.error;
      all.push(...((result.data ?? []) as T[]));
      if ((result.data?.length ?? 0) < 500) return all;
    }
  }
  // Last 90 days only: keeps the read small on long-running academies.
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - 90 * 86400000).toISOString();
  const [attendance, observations, recipients, overdue] = await Promise.all([
    paged<{ student_id: string; status: 'present' | 'late' | 'absent' }>('attendance', 'session_id,student_id,status', q => q.gte('updated_at', since)),
    paged<{ id: string; created_at: string }>('observations', 'id,created_at', q => q.eq('status', 'recorded')),
    paged<{ observation_id: string; student_id: string }>('observation_recipients', 'observation_id,student_id'),
    paged<{ id: string; enrolment_id: string }>('fee_invoice_balances', 'id,enrolment_id', q => q.lt('due_on', today).gt('balance_paise', 0).is('voided_at', null)),
  ]);
  const at = new Map(observations.map(o => [o.id, o.created_at]));
  const updates = recipients.flatMap(r => at.has(r.observation_id) ? [{ student_id: r.student_id, at: at.get(r.observation_id)! }] : []);
  return { attendance, updates, overdueEnrolments: overdue.map(i => i.enrolment_id) };
}

// Student profile reads. Both reject on error so the card can say "could not load" instead of implying "none".
export async function loadParentConnection(academy: string, student: string): Promise<boolean> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.from('parent_coach_links').select('id,active').eq('academy_id', academy).eq('student_id', student).eq('active', true);
  if (result.error) throw result.error;
  return (result.data ?? []).length > 0;
}
export async function loadStudentConsents(academy: string, student: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.from('coach_media_consents').select('student_id,guardian_name,evidence_note,allow_photos,allow_videos,allow_parent_sharing,recorded_at').eq('academy_id', academy).eq('student_id', student);
  if (result.error) throw result.error;
  return ((result.data ?? [])[0] ?? null) as import('../class-media/model').MediaConsent | null;
}
// Withdrawal is a new all-false consent event through the existing RPC; it also cancels unsent shares.
export async function recordConsentWithdrawal(academy: string, student: string, guardian: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('record_coach_media_consent', { target_academy: academy, target_student: student, guardian_name: guardian.trim(), evidence_note: 'Consent withdrawn by guardian (recorded by coach)', allow_photos: false, allow_videos: false, allow_parent_sharing: false });
  if (result.error) throw result.error;
}
