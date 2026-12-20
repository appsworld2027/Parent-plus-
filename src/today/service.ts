import { assertWithinPages } from '../shared/paging';
import { supabase } from '../auth/client';
import { diagnostics } from '../diagnostics';
import type { Student } from '../roster/model';
import type { Enrolment } from '../roster/model';
import type { Observation } from '../observations/model';
import type { Recipient } from '../observations/model';
import type { Invoice } from '../fees/model';
import { loadOverdueInvoices } from '../fees/service';
import { loadInbox, unreadTotal } from '../messages/inbox';
import { countPastMissingAttendance } from './needsYou';

export type NeedsYouData = {
  students: Student[];
  enrolments: Enrolment[];
  observations: Observation[];
  recipients: Recipient[];
  invoices: Invoice[];
  // A part that failed while the rest loaded; its data above is empty and must not be read as "nothing to do".
  feedbackFailed: boolean;
  feesFailed: boolean;
  // #105 additive V4 queue counts (fail-soft to 0 so unmocked/unavailable RPCs never block Today).
  trialRequestsCount: number;
  parentApprovalsCount: number;
  unreadMessagesCount: number;
  pastMissingAttendanceCount: number;
};

export async function loadNeedsYouData(
  academyId: string,
  today: string,
  timezone = 'Asia/Kolkata',
  role: 'Owner' | 'Admin' | 'Coach' = 'Owner'
): Promise<NeedsYouData> {
  if (!supabase) throw new Error('Client unavailable');

  // Paged loading for students and enrolments (like roster/service.ts)
  async function rows(table: string, columns: string): Promise<unknown[]> {
    const all: unknown[] = [];
    for (let offset = 0; ; offset += 500) {
      assertWithinPages(offset, 500, table);
      const result = await supabase!
        .from(table)
        .select(columns)
        .eq('academy_id', academyId)
        .order('id')
        .range(offset, offset + 499);
      if (result.error) throw result.error;
      all.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) return all;
    }
  }

  async function loadFeedback() {
    // Only select what the count needs: id, status, recorded_at with status = recorded and recorded_at >= now - 7 days
    // Paged to avoid PostgREST 1000-row cap (same pattern as roster/service.ts)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const recentRecordedObservations: Pick<Observation, 'id' | 'status' | 'recorded_at'>[] = [];
    for (let offset = 0; ; offset += 500) {
      assertWithinPages(offset, 500, 'observations');
      const result = await supabase!
        .from('observations')
        .select('id,status,recorded_at')
        .eq('academy_id', academyId)
        .eq('status', 'recorded')
        .gte('recorded_at', sevenDaysAgo)
        .order('id')
        .range(offset, offset + 499);
      if (result.error) throw result.error;
      recentRecordedObservations.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) break;
    }

    // Recipients only for those observation ids
    const observationIds = recentRecordedObservations.map(o => o.id);
    let recipients: Recipient[] = [];
    if (observationIds.length > 0) {
      // Fetch in chunks of 100 ids to keep URL size reasonable (~3.7 KB vs ~18.5 KB for 500)
      for (let i = 0; i < observationIds.length; i += 100) {
        const chunk = observationIds.slice(i, i + 100);
        const result = await supabase!
          .from('observation_recipients')
          .select('observation_id,student_id')
          .eq('academy_id', academyId)
          .in('observation_id', chunk);
        if (result.error) throw result.error;
        recipients.push(...(result.data ?? []));
      }
    }
    return { observations: recentRecordedObservations as Observation[], recipients };
  }

  async function loadTrialsCount(): Promise<number> {
    if (role === 'Coach') return 0;
    const r = await supabase!.from('trial_requests').select('id').eq('academy_id', academyId).eq('status', 'requested').limit(100);
    if (r.error || !Array.isArray(r.data)) return 0;
    return r.data.length;
  }

  async function loadApprovalsCount(): Promise<number> {
    if (typeof (supabase as { rpc?: unknown }).rpc !== 'function') return 0;
    const r = await supabase!.rpc('get_coach_parent_requests', { target_academy: academyId });
    if (r.error || !Array.isArray(r.data)) return 0;
    return r.data.length;
  }

  async function loadUnreadCount(): Promise<number> {
    if (role === 'Coach' || typeof (supabase as { rpc?: unknown }).rpc !== 'function') return 0;
    const r = await loadInbox(supabase as never, 'coach');
    return r.ok ? unreadTotal(r.rows) : 0;
  }

  async function loadPastMissingCount(): Promise<number> {
    const nowIso = new Date().toISOString();
    const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const r = await supabase!
      .from('class_sessions')
      .select('starts_at,status,attendance_revision')
      .eq('academy_id', academyId)
      .eq('attendance_revision', 0)
      .neq('status', 'cancelled')
      .lt('starts_at', nowIso)
      .gte('starts_at', thirtyDaysAgoIso)
      .limit(200);
    if (r.error || !Array.isArray(r.data)) return 0;
    return countPastMissingAttendance(
      r.data as { starts_at: string; status: string; attendance_revision: number }[],
      today,
      timezone
    );
  }

  // The three core parts load together; the four extra V4 queues fail soft to 0.
  const [base, feedback, fees, trials, approvals, unread, pastMissing] = await Promise.allSettled([
    Promise.all([rows('students', 'id,name,age_years,archived_at'), rows('enrolments', 'id,student_id,batch_id,starts_on,ends_on')]),
    loadFeedback(),
    loadOverdueInvoices(academyId, today),
    loadTrialsCount(),
    loadApprovalsCount(),
    loadUnreadCount(),
    loadPastMissingCount(),
  ]);
  if (base.status === 'rejected') throw base.reason;
  if (feedback.status === 'rejected' && fees.status === 'rejected') throw feedback.reason;
  const [students, enrolments] = base.value;
  return {
    students: students as Student[], enrolments: enrolments as Enrolment[],
    observations: feedback.status === 'fulfilled' ? feedback.value.observations : [],
    recipients: feedback.status === 'fulfilled' ? feedback.value.recipients : [],
    invoices: fees.status === 'fulfilled' ? fees.value : [],
    feedbackFailed: feedback.status === 'rejected', feesFailed: fees.status === 'rejected',
    trialRequestsCount: trials.status === 'fulfilled' ? trials.value : 0,
    parentApprovalsCount: approvals.status === 'fulfilled' ? approvals.value : 0,
    unreadMessagesCount: unread.status === 'fulfilled' ? unread.value : 0,
    pastMissingAttendanceCount: pastMissing.status === 'fulfilled' ? pastMissing.value : 0,
  };
}
