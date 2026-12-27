// What was noted about each child and said to them lately, so that Feedback does not offer the same words again at once. Read for the coach only; row level security scopes every row, and no word of it is shown.
import { useEffect, useState } from 'react';
import { supabase } from '../../auth/client';
import type { SeenFact } from './model';

const DAY = 86_400_000, DAYS = 28, AT_ONCE = 100; // ids in one address
export type Past = { noted: (SeenFact & { child: string })[]; messages: { batch: string; /** null: the whole class. */ child: string | null; note: string }[] };
export const NO_PAST: Past = { noted: [], messages: [] };
export type PastClient = Pick<NonNullable<typeof supabase>, 'from'>;

export const notedOf = (past: Past, child: string): SeenFact[] => past.noted.filter(n => n.child === child).map(({ skills, milestone, at }) => ({ skills, milestone, at }));
/** A message to the class went to each of its children; a message about one child is that child's alone. */
export const saidTo = (past: Past, batch: string, child: string | null): string[] => past.messages.filter(m => (m.child === null ? m.batch === batch : m.child === child)).map(m => m.note);

type Row = Record<string, unknown>;
const rowsOf = async (q: PromiseLike<{ data: unknown; error: unknown }>): Promise<Row[]> => { const r = await q; if (r.error) throw r.error; return (r.data ?? []) as Row[]; };
async function messagesOf(academy: string, now: Date, db: PastClient): Promise<Past['messages']> {
  const sent = await rowsOf(db.from('observations').select('id,batch_id,audience,note').eq('academy_id', academy).eq('status', 'recorded').gte('recorded_at', new Date(now.getTime() - DAYS * DAY).toISOString()).order('recorded_at', { ascending: false }).limit(500));
  const about = sent.filter(o => o.audience === 'student').map(o => String(o.id)), parts = Array.from({ length: Math.ceil(about.length / AT_ONCE) }, (_, i) => about.slice(i * AT_ONCE, (i + 1) * AT_ONCE));
  const whose = new Map((await Promise.all(parts.map(ids => rowsOf(db.from('observation_recipients').select('observation_id,student_id').eq('academy_id', academy).in('observation_id', ids)).catch(() => [])))).flat().map(r => [String(r.observation_id), String(r.student_id)]));
  return sent.filter(o => o.audience !== 'student' || whose.has(String(o.id))).map(o => ({ batch: String(o.batch_id), child: o.audience === 'student' ? whose.get(String(o.id))! : null, note: String(o.note ?? '') }));
}
const notesOf = async (academy: string, db: PastClient): Promise<Past['noted']> => (await rowsOf(db.from('feedback_facts').select('student_id,skills,milestone,recorded_at').eq('academy_id', academy).order('recorded_at', { ascending: false }).limit(1000)))
  .map(f => ({ child: String(f.student_id), skills: (f.skills as string[] | null) ?? [], milestone: (f.milestone as string | null) ?? '', at: String(f.recorded_at) }));

/** It only orders what is offered, so a part that cannot be read is empty, and a slow answer is not waited for. Never fails. */
export async function loadPast(academy: string, now = new Date(), db: PastClient | null = supabase, wait = 2500): Promise<Past> {
  if (!db) return NO_PAST; let timer: ReturnType<typeof setTimeout> | undefined;
  const read = Promise.all([notesOf(academy, db).catch(() => []), messagesOf(academy, now, db).catch(() => [])]).then(([noted, messages]) => ({ noted, messages }));
  return Promise.race([read, new Promise<Past>(done => { timer = setTimeout(() => done(NO_PAST), wait); })]).finally(() => clearTimeout(timer));
}
/** null while it is on its way. Read each time the screen opens, so what was just sent counts; kept nowhere. */
export function usePast(academy: string | null): Past | null {
  const [read, setRead] = useState<{ academy: string; past: Past } | null>(null);
  useEffect(() => { let live = true; if (academy) void loadPast(academy).then(past => { if (live) setRead({ academy, past }); }); return () => { live = false; }; }, [academy]);
  return read && read.academy === academy ? read.past : null;
}
