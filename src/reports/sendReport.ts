// W1-T8: in-app delivery of a monthly report. The previewed text is saved as one recorded note for that single child and queued
// through queue_parent_feedback, so only the linked parent of that child can read it. Nothing leaves the app (never WhatsApp).
type Db = { rpc: (name: string, args: Record<string, unknown>) => any; from: (table: string) => any };

// A sent report starts with "<academy> — <Month YYYY> progress for <child>". Used to keep it out of later reports' coach notes.
export const isSentReport = (note: string) => / — [A-Za-z]+ \d{4} progress for /.test(note.split('\n')[0] ?? '');

export async function sendMonthlyReportInApp(db: Db, a: { academy: string; student: string; text: string; observationId: string; requestId: string; previewed: boolean }): Promise<string[]> {
  if (!a.previewed || !a.text.trim()) throw new Error('Preview the report before sending it.');
  const batches = await db.from('enrolments').select('batch_id').eq('academy_id', a.academy).eq('student_id', a.student).is('ends_on', null).order('starts_on', { ascending: false }).limit(1);
  if (batches.error) throw batches.error;
  const batch = batches.data?.[0]?.batch_id;
  if (!batch) throw new Error('This child needs a current class before a report can be sent.');
  const saved = await db.rpc('save_observation', { target_academy: a.academy, target_observation: a.observationId, expected_revision: 0, target_batch: batch, target_session: null, audience_kind: 'student', recipient_ids: [a.student], note_text: a.text, desired_status: 'recorded' }).single();
  if (saved.error) throw saved.error;
  const value = saved.data as { id: string; revision: number; status: string } | null;
  if (!value || value.id !== a.observationId || value.status !== 'recorded' || !Number.isInteger(value.revision)) throw new Error('Report save not confirmed');
  const queued = await db.rpc('queue_parent_feedback', { target_academy: a.academy, target_observation: a.observationId, expected_revision: value.revision, target_request: a.requestId, selected_students: [a.student], selected_media: [] });
  if (queued.error) throw queued.error;
  if (!Array.isArray(queued.data) || queued.data.length !== 1 || typeof queued.data[0] !== 'string') throw new Error('Report delivery not confirmed');
  return queued.data as string[];
}
