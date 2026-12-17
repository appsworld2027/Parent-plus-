// V4+ lane sched, row 15.08: reusable batch templates. A template is the SHAPE of a batch (weekdays, start time, class length,
// room, programme weeks, discipline) and never holds a child's or family's data. Pack defaults give a starter; a coach's own batch
// can be saved as a template. Applying one only PLANS dates through repeat.ts (the coach reviews and saves them); nothing is created.
// Device-only storage, like the teaching path: an unreadable store fails closed and damaged text is kept aside.
import { localParts, type ClassSession } from '../classes/model';
import { planRepeats, type RepeatItem, type RepeatSkip } from '../classes/repeat';
import type { Batch } from '../roster/model';
import type { ExpertisePack, PackCode } from './types';

export const MAX_TEMPLATES = 20, NAME_MAX = 80;
export type BatchTemplate = {
  id: string; name: string; packCode: PackCode; source: 'pack' | 'coach';
  weekdays: number[]; startTime: string; minutes: number; room: string; programmeWeeks: number | null; // weekdays: 0 = Sunday
};
export type TemplateKV = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void>; removeItem: (k: string) => Promise<void> };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY = 86_400_000;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekdayOf = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const validDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`)) && addDays(d, 0) === d;
const clean = (s: string) => s.trim().slice(0, NAME_MAX);
const mode = <T>(xs: T[], tie: (a: T, b: T) => number): T | undefined => {
  const n = new Map<T, number>(); for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || tie(a[0], b[0]))[0]?.[0];
};
const endOf = (start: string, minutes: number) => { const m = Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + minutes; return m >= 1440 ? null : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// Pack default: a starting class length (45 minutes, 60 for physical disciplines, as in the planner's examples); the coach chooses days and time.
export function packStarterTemplate(pack: ExpertisePack): BatchTemplate {
  const minutes = pack.physical ? 60 : 45;
  return { id: `pack-${pack.code}`, name: clean(`${pack.label} class`), packCode: pack.code, source: 'pack', weekdays: [], startTime: '16:00', minutes, room: '', programmeWeeks: null };
}

// The batch's own shape from its classes within 28 days either side of now (cancelled ones ignored). No recent classes → null.
export function templateFromBatch({ batch, sessions, timezone, now, packCode, newId }: { batch: Batch; sessions: ClassSession[]; timezone: string; now: Date; packCode: PackCode; newId: () => string }): BatchTemplate | null {
  const from = now.getTime() - 28 * DAY;
  const own = sessions.filter(s => s.batch_id === batch.id && s.status !== 'cancelled' && Date.parse(s.starts_at) >= from && Date.parse(s.starts_at) <= now.getTime() + 28 * DAY);
  if (!own.length) return null;
  const parts = own.map(s => localParts(s.starts_at, timezone));
  const startTime = mode(parts.map(p => p.time), (a, b) => a.localeCompare(b))!;
  const minutes = mode(own.map(s => Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000)).filter(m => m > 0), (a, b) => a - b);
  if (!minutes) return null;
  const weekdays = [...new Set(parts.map(p => weekdayOf(p.date)))].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)); // Monday first
  return { id: newId(), name: clean(batch.name), packCode, source: 'coach', weekdays, startTime, minutes, room: batch.room.trim().slice(0, 100), programmeWeeks: null };
}

export type ApplyResult = { ok: true; items: RepeatItem[]; skipped: RepeatSkip[] } | { ok: false; reason: string };
// Plans (never creates) the classes of `weeks` weeks from `startDate` for a new batch: each weekday's first date on or after the start.
export function applyTemplate(t: BatchTemplate, i: { batchId: string; startDate: string; weeks: number; timezone: string; existing: { batch_id: string; starts_at: string }[]; holidayDates?: string[]; newId: () => string }): ApplyResult {
  if (!t.weekdays.length) return { ok: false, reason: 'Choose at least one day of the week for this template.' };
  if (!validDate(i.startDate)) return { ok: false, reason: 'Enter the first class date as YYYY-MM-DD.' };
  const endTime = endOf(t.startTime, t.minutes);
  if (!TIME.test(t.startTime) || !endTime) return { ok: false, reason: 'This template\'s class would run past midnight. Change its start time or length.' };
  const items: RepeatItem[] = [], skipped: RepeatSkip[] = [];
  for (const wd of [...new Set(t.weekdays)]) {
    const first = addDays(i.startDate, (wd - weekdayOf(i.startDate) + 7) % 7);
    const plan = planRepeats({ batch: i.batchId, startDate: first, startTime: t.startTime, endTime, room: t.room, weeks: i.weeks }, { timezone: i.timezone, existing: i.existing, holidayDates: i.holidayDates, newId: i.newId });
    if (!plan.ok) return plan;
    items.push(...plan.items); skipped.push(...plan.skipped);
  }
  items.sort((a, b) => a.date.localeCompare(b.date)); skipped.sort((a, b) => a.date.localeCompare(b.date));
  return { ok: true, items, skipped };
}

export const templatesKey = (academy: string) => `batchtemplates:v1:${academy}`;
const isTemplate = (t: unknown): t is BatchTemplate => {
  const x = t as BatchTemplate | null;
  return !!x && typeof x.id === 'string' && x.id.length > 0 && typeof x.name === 'string' && x.name.length <= NAME_MAX && typeof x.packCode === 'string' && (x.source === 'pack' || x.source === 'coach')
    && Array.isArray(x.weekdays) && x.weekdays.every(d => Number.isInteger(d) && d >= 0 && d <= 6) && typeof x.startTime === 'string' && TIME.test(x.startTime)
    && Number.isInteger(x.minutes) && x.minutes >= 10 && x.minutes <= 240 && typeof x.room === 'string' && x.room.length <= 100
    && (x.programmeWeeks === null || (Number.isInteger(x.programmeWeeks) && x.programmeWeeks >= 1 && x.programmeWeeks <= 52));
};
// Throws when the store cannot be read (callers refuse to save over data they could not read). Damaged text → [] and a copy is kept aside.
async function read(kv: TemplateKV, academy: string): Promise<BatchTemplate[]> {
  const raw = await kv.getItem(templatesKey(academy));
  if (!raw) return [];
  let parsed: unknown; try { parsed = JSON.parse(raw); } catch { parsed = null; }
  if (!Array.isArray(parsed)) { try { await kv.setItem(`${templatesKey(academy)}:damaged`, raw); } catch { /* best effort */ } return []; }
  return parsed.filter(isTemplate).slice(0, MAX_TEMPLATES);
}
export async function loadTemplates(kv: TemplateKV, academy: string): Promise<BatchTemplate[]> {
  try { return await read(kv, academy); } catch { return []; }
}
// Like loadTemplates but tells "none saved" apart from "could not read" so a screen can say so.
export async function loadTemplatesChecked(kv: TemplateKV, academy: string): Promise<{ ok: true; list: BatchTemplate[] } | { ok: false }> {
  try { return { ok: true, list: await read(kv, academy) }; } catch { return { ok: false }; }
}
export async function saveTemplate(kv: TemplateKV, academy: string, t: BatchTemplate): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isTemplate(t)) return { ok: false, error: 'This template is not valid.' };
  let all: BatchTemplate[]; try { all = await read(kv, academy); } catch { return { ok: false, error: 'Could not read your saved templates. Nothing was changed.' }; }
  const next = all.some(x => x.id === t.id) ? all.map(x => x.id === t.id ? t : x) : [...all, t];
  if (next.length > MAX_TEMPLATES) return { ok: false, error: `You can keep up to ${MAX_TEMPLATES} templates. Remove one first.` };
  try { await kv.setItem(templatesKey(academy), JSON.stringify(next)); } catch { return { ok: false, error: 'Could not save the template. Try again.' }; }
  return { ok: true };
}
