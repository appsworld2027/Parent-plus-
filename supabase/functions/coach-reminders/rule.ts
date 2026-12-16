// Server-side mirror of src/classes/coachReminders.ts dueReminders (V4+ 15.07, D-V4P-L7-02). Self-contained (no app imports) so Deno can load it;
// tests/v4plus/coach-reminder-push-rule.test.ts proves it gives the same output as the app. Text names a batch and a time or a count, never a child or family.
export type Prefs = { beforeClass: boolean; endOfDay: boolean; holiday: boolean };
export type Session = { id: string; batch_id: string; starts_at: string; ends_at?: string; room?: string; status: 'scheduled' | 'completed' | 'cancelled'; attendance_revision: number };
export type Due = { kind: 'beforeClass' | 'endOfDay' | 'holiday'; key: string; text: string };
export type RuleInput = { sessions: Session[]; now: Date; timezone: string; holidayDates: string[]; batchNames: Record<string, string>; drafts?: number };
const LEAD_MS = 30 * 60_000, EVENING_FROM = '18:00';

function parts(iso: string, timezone: string) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = f.formatToParts(new Date(iso)); const g = (t: string) => p.find(x => x.type === t)!.value;
  return { date: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour')}:${g('minute')}` };
}
const classesLine = (n: number) => `${n} ${n === 1 ? 'class needs' : 'classes need'} attendance`;
const draftsLine = (n: number) => `${n} feedback ${n === 1 ? 'draft' : 'drafts'} to finish`;

export function serverDueReminders(on: Prefs, i: RuleInput): Due[] {
  const out: Due[] = [];
  const today = parts(i.now.toISOString(), i.timezone);
  const todays = i.sessions.filter(s => s.status !== 'cancelled' && parts(s.starts_at, i.timezone).date === today.date);
  if (on.beforeClass) {
    for (const s of i.sessions) {
      const gap = Date.parse(s.starts_at) - i.now.getTime();
      if (s.status === 'scheduled' && gap > 0 && gap <= LEAD_MS) out.push({ kind: 'beforeClass', key: `beforeClass:${s.id}`, text: `${i.batchNames[s.batch_id] ?? 'Your class'} starts at ${parts(s.starts_at, i.timezone).time}.` });
    }
  }
  if (on.endOfDay && today.time >= EVENING_FROM) {
    const needing = i.sessions.filter(s => s.status !== 'cancelled' && s.attendance_revision === 0 && Date.parse(s.starts_at) <= i.now.getTime() && parts(s.starts_at, i.timezone).date === today.date).length;
    const drafts = i.drafts ?? 0;
    const lines = [needing ? `${classesLine(needing)}.` : '', drafts ? `${draftsLine(drafts)}.` : ''].filter(Boolean);
    if (lines.length) out.push({ kind: 'endOfDay', key: `endOfDay:${today.date}`, text: lines.join(' ') });
  }
  if (on.holiday && todays.length && i.holidayDates.includes(today.date)) out.push({ kind: 'holiday', key: `holiday:${today.date}`, text: 'You have a class today and it is on your holiday list.' });
  return out;
}

export type PushBody = { title: string; body: string; url: string; tag: string };
const GENERIC = 'You have a reminder in Parent Plus.';
// Last line of defence: only the three known sentence shapes leave the server. A batch name must be one of the coach's own batch names (when given).
export function pushBody(r: Due, opts: { allowedBatchNames?: string[] } = {}): PushBody {
  const okBatch = (n: string) => n === 'Your class' || !opts.allowedBatchNames || opts.allowedBatchNames.includes(n);
  let ok = false;
  if (r.kind === 'beforeClass') { const m = /^(.{1,100}) starts at \d{2}:\d{2}\.$/.exec(r.text); ok = !!m && okBatch(m[1]); }
  else if (r.kind === 'endOfDay') ok = new RegExp(`^(\\d+ (class needs|classes need) attendance\\.)?( ?\\d+ feedback (draft|drafts) to finish\\.)?$`).test(r.text) && r.text.length > 0;
  else ok = r.text === 'You have a class today and it is on your holiday list.';
  return { title: 'Parent Plus', body: ok ? r.text : GENERIC, url: '/coach', tag: r.key };
}
