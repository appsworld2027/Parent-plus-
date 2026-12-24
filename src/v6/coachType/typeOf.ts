// Which of the 13 coach types (01-PRODUCT-SPEC section 2) a coach is, from facts the app already has; never asked (V6-R-36), and why. Pure: no clock, screen or database.
// The first line that is true wins: the role in somebody else's academy, a long break, the coach's own correction in Settings, and only then a guess. A fact that is not known never decides; with none left it is the independent coach.
import type { CoachTypeId } from '../../curriculum';
import { localParts } from '../../classes/model';
import type { DeclaredCoachType, TeachingMode } from '../../persona';
import { LONG_AWAY_DAYS } from '../today/stage';

/** One weekly class: 0 is Monday; `from` is "16:30". */
export type WeekClass = { day: number; from: string; minutes: number; batch: string; place: string };
export type WeekFrom = 'voice' | 'photo' | 'text' | 'manual';
export type CoachRole = 'Owner' | 'Admin' | 'Coach' | /** Takes attendance for a class; has no academy of their own in the app. */ 'Assistant';
/** What only the coach's own record says. Anything left out is not known. */
export type AboutCoach = { /** The owner's own answer in Settings. */ corrected?: DeclaredCoachType | null; teaches?: TeachingMode | null; /** How the first week came in. */ weekFrom?: WeekFrom | null; /** Somebody else also works in this academy. */ staff?: boolean };
export type TypeFacts = AboutCoach & { role: CoachRole; daysAway?: number | null; hasClasses?: boolean; hasCourse?: boolean; students?: number; week?: readonly WeekClass[] };

const FULL_WEEK = 18 * 60, MANY = 4, FEW_DAYS = 3, EVENING = '17:00', SATURDAY = 5;
/** Only these can be chosen in one's own academy (Settings, "Coach type"). */
const OWN = { independent: 'independent', home_tutor: 'home_tutor', part_time: 'part_time', academy_owner: 'academy_owner', academy_coach: null } as const satisfies Record<DeclaredCoachType, CoachTypeId | null>;
/** `by`: the fact that decided; `value`: what it was. For logs, tests and support: what a coach reads comes from the library. */
export type CoachTypeWhy = { type: CoachTypeId; by: 'role' | 'daysAway' | 'corrected' | 'staff' | 'weekFrom' | 'students' | 'places' | 'hours' | 'teaches' | 'classes' | 'freeDays' | 'nothing'; value?: string | number };

export function whyCoachType(f: TypeFacts): CoachTypeWhy {
  if (f.role !== 'Owner') return { type: ({ Assistant: 'assistant', Admin: 'academy_admin', Coach: 'invited' } as const)[f.role], by: 'role', value: f.role };
  if ((f.daysAway ?? 0) >= LONG_AWAY_DAYS) return { type: 'returning', by: 'daysAway', value: f.daysAway! };
  const own = f.corrected ? OWN[f.corrected] : null; if (own) return { type: own, by: 'corrected', value: own };
  if (f.staff) return { type: 'academy_owner', by: 'staff' };

  const week = f.week ?? [], brought = f.weekFrom === 'photo' || f.weekFrom === 'text' ? { type: 'existing_timetable', by: 'weekFrom', value: f.weekFrom } as const : null;
  const fresh = (f.hasClasses ?? week.length > 0) && f.students === 0 ? { type: 'new_no_students', by: 'students', value: 0 } as const : null;
  // Classes without students or course: the shape of the week says little yet.
  if (fresh && !f.hasCourse) return brought ?? fresh;
  const places = new Set(week.map(c => c.place.trim().toLowerCase()).filter(Boolean)).size, minutes = week.reduce((n, c) => n + c.minutes, 0), classes = new Set(week.map(c => c.batch)).size, days = new Set(week.map(c => c.day)).size;
  if (places > 1) return { type: 'multi_location', by: 'places', value: places };
  if (minutes >= FULL_WEEK) return { type: 'full_time', by: 'hours', value: Math.round(minutes / 60) };
  if (f.teaches === 'at_home' || f.teaches === 'learner_home') return { type: 'home_tutor', by: 'teaches', value: f.teaches };
  if (classes >= MANY) return { type: 'multi_batch', by: 'classes', value: classes };
  if (days && days <= FEW_DAYS && week.every(c => c.day >= SATURDAY || c.from >= EVENING)) return { type: 'part_time', by: 'freeDays', value: days };
  return brought ?? fresh ?? { type: 'independent', by: 'nothing' };
}
export const coachTypeOf = (f: TypeFacts): CoachTypeId => whyCoachType(f).type;

/** The part of what Today reads that this needs (src/v6/today/model.ts, TodayRows). */
export type TypeRows = { timezone: string; batches: readonly { id: string }[]; sessions: readonly { id: string; batch_id: string; starts_at: string; ends_at: string; status: string; room?: string | null }[]; studentCount: number; courseSince: string | null; about?: AboutCoach };
const DAY = 86_400_000, WEEKS = 2; // two, so that one cancelled date or holiday does not hide a weekly class
export function typeFacts(rows: TypeRows, role: CoachRole, daysAway: number | null, now: Date): TypeFacts {
  const live = new Set(rows.batches.map(b => b.id)), from = now.getTime(), week = new Map<string, WeekClass>();
  for (const s of rows.sessions) {
    const start = Date.parse(s.starts_at); if (s.status === 'cancelled' || !live.has(s.batch_id) || start < from || start >= from + WEEKS * 7 * DAY) continue;
    const { date, time } = localParts(s.starts_at, rows.timezone), day = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7, key = `${day}|${time}|${s.batch_id}`;
    if (!week.has(key)) week.set(key, { day, from: time, minutes: Math.round((Date.parse(s.ends_at) - start) / 60_000), batch: s.batch_id, place: (s.room ?? '').trim() });
  }
  return { ...rows.about, role, daysAway, hasClasses: rows.batches.length > 0, hasCourse: rows.courseSince !== null, students: rows.studentCount, week: [...week.values()] };
}
