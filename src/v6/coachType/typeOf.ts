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
export type AboutCoach = { /** The owner's own answer in Settings. */ corrected?: DeclaredCoachType | null; teaches?: TeachingMode | null; /** How the first week came in. */ weekFrom?: WeekFrom | null };
export type TypeFacts = AboutCoach & { role: CoachRole; /** Somebody else also works in this academy. */ staff?: boolean; daysAway?: number | null; hasClasses?: boolean; hasCourse?: boolean; students?: number; week?: readonly WeekClass[] };

/** The place of a class without the room in it: "Room 2, City Hall" is City Hall; "Room 2" alone names no place. */
const ROOM = /^(?:room|hall|studio|court|ground|floor)\s+(?:no\.?\s*)?[a-z0-9]{1,2}$/;
const venue = (place: string) => place.toLowerCase().split(',').map(x => x.trim()).filter(x => x && !ROOM.test(x)).pop() ?? '';
/** A home, the coach's or a child's, as a coach writes it: "at my home", "Kabir's home", "मेरे घर". Not a children's home or an opera house. */
const HOME = /^(?:(?:at|in|from) )?(?:(?:my|our|their|own|student'?s?|learner'?s?|child'?s|coach'?s|teacher'?s|(?!children's|people's|elder'?s)[^\s']+'s) )?(?:own )?home$|^(?:(?:at|in|from) )?(?:my|our|student'?s|child'?s) (?:house|place)$|^(?:(?:mere|mera|apne|apna|hamare) )?ghar(?: par| pe)?$/;
const HOMES = new Set('घर घरी घरे घरात বাড়ি বাড়ি বাড়িতে বাড়িতে বাসা বাসায় ঘৰ ঘৰত வீடு வீட்டில் ఇల్లు ఇంట్లో ಮನೆ ಮನೆಯಲ್ಲಿ വീട് വീട്ടിൽ ઘર ઘરે ਘਰ گھر ଘର ଘରେ'.split(' '));
const isHome = (place: string) => place.toLowerCase().replace(/[’`]/g, "'").split(',').map(x => x.trim().replace(/\s+/g, ' ')).some(x => HOME.test(x) || (x.split(' ').length <= 3 && x.split(' ').some(w => HOMES.has(w))));
const FULL_WEEK = 18 * 60, MANY = 4, FEW_DAYS = 3, EVENING = '17:00', SATURDAY = 5;
/** Only these can be chosen in one's own academy (Settings, "Coach type"). */
const OWN = { independent: 'independent', home_tutor: 'home_tutor', part_time: 'part_time', academy_owner: 'academy_owner', academy_coach: null } as const satisfies Record<DeclaredCoachType, CoachTypeId | null>;
/** `by`: the fact that decided; `value`: what it was. For logs, tests and support: what a coach reads comes from the library. */
export type CoachTypeWhy = { type: CoachTypeId; by: 'role' | 'daysAway' | 'corrected' | 'staff' | 'weekFrom' | 'students' | 'places' | 'atHome' | 'hours' | 'teaches' | 'classes' | 'freeDays' | 'nothing'; value?: string | number };

export function whyCoachType(f: TypeFacts): CoachTypeWhy {
  if (f.role !== 'Owner') return { type: ({ Assistant: 'assistant', Admin: 'academy_admin', Coach: 'invited' } as const)[f.role], by: 'role', value: f.role };
  if ((f.daysAway ?? 0) >= LONG_AWAY_DAYS) return { type: 'returning', by: 'daysAway', value: f.daysAway! };
  const own = f.corrected ? OWN[f.corrected] : null; if (own) return { type: own, by: 'corrected', value: own };
  if (f.staff) return { type: 'academy_owner', by: 'staff' };

  const week = f.week ?? [], brought = f.weekFrom === 'photo' || f.weekFrom === 'text' ? { type: 'existing_timetable', by: 'weekFrom', value: f.weekFrom } as const : null;
  const fresh = (f.hasClasses ?? week.length > 0) && f.students === 0 ? { type: 'new_no_students', by: 'students', value: 0 } as const : null;
  // Classes without students or course: the shape of the week says little yet.
  if (fresh && !f.hasCourse) return brought ?? fresh;
  const places = new Set(week.map(c => venue(c.place)).filter(Boolean)).size, minutes = week.reduce((n, c) => n + c.minutes, 0), classes = new Set(week.map(c => c.batch)).size, days = new Set(week.map(c => c.day)).size;
  const named = week.filter(c => c.place.trim()), home = !f.teaches && named.length > 0 && named.every(c => isHome(c.place)); // their own answer about where counts more
  if (f.teaches === 'learner_home') return { type: 'home_tutor', by: 'teaches', value: f.teaches }; // several places are normal for them
  if (places > 1 && !home) return { type: 'multi_location', by: 'places', value: places };
  if (minutes >= FULL_WEEK) return { type: 'full_time', by: 'hours', value: Math.round(minutes / 60) };
  if (f.teaches === 'at_home') return { type: 'home_tutor', by: 'teaches', value: f.teaches };
  if (home) return { type: 'home_tutor', by: 'atHome', value: named.length };
  if (classes >= MANY) return { type: 'multi_batch', by: 'classes', value: classes };
  if (days && days <= FEW_DAYS && week.every(c => c.day >= SATURDAY || c.from >= EVENING)) return { type: 'part_time', by: 'freeDays', value: days };
  return brought ?? fresh ?? { type: 'independent', by: 'nothing' };
}
export const coachTypeOf = (f: TypeFacts): CoachTypeId => whyCoachType(f).type;

/** The part of what Today reads that this needs (src/v6/today/model.ts, TodayRows). */
export type TypeRows = { timezone: string; batches: readonly { id: string }[]; sessions: readonly { id: string; batch_id: string; starts_at: string; ends_at: string; status: string; room?: string | null }[]; studentCount: number; courseUnknown?: boolean; courseSince: string | null; /** Left out: the coach's own record could not be read. */ about?: AboutCoach; staff?: boolean };
const WEEK = 7 * 86_400_000;
export function typeFacts(rows: TypeRows, role: CoachRole, daysAway: number | null, now: Date): TypeFacts {
  const live = new Set(rows.batches.map(b => b.id)), from = now.getTime();
  // Each of the next two weeks by itself, and the fuller one counts: one cancelled date or holiday does not hide a weekly class, and a change of time does not count it twice.
  const weeks = [new Map<string, WeekClass>(), new Map<string, WeekClass>()];
  for (const s of rows.sessions) {
    const start = Date.parse(s.starts_at), week = start < from ? undefined : weeks[Math.floor((start - from) / WEEK)]; if (!week || s.status === 'cancelled' || !live.has(s.batch_id)) continue;
    const { date, time } = localParts(s.starts_at, rows.timezone), day = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
    week.set(`${day}|${time}|${s.batch_id}`, { day, from: time, minutes: Math.round((Date.parse(s.ends_at) - start) / 60_000), batch: s.batch_id, place: (s.room ?? '').trim() });
  }
  const [a, b] = weeks.map(w => [...w.values()]), minutes = (w: WeekClass[]) => w.reduce((n, c) => n + c.minutes, 0);
  return { ...rows.about, role, daysAway, staff: rows.staff, hasClasses: rows.batches.length > 0, hasCourse: rows.courseSince !== null || (!!rows.courseUnknown && rows.studentCount > 0), students: rows.studentCount, week: minutes(b) > minutes(a) ? b : a };
}
/** null: the owner's own record was not read, so a correction may exist that nobody knows of. Then there is no type, and V6's own words stay. */
export const typeOfRows = (rows: TypeRows, role: CoachRole, daysAway: number | null, now: Date): CoachTypeId | null => (role === 'Owner' && !rows.about ? null : coachTypeOf(typeFacts(rows, role, daysAway, now)));
/** What the app would say of an owner without their correction and without a break: Settings names it and lets them correct it. */
export const guessOfRows = (rows: TypeRows, now: Date): CoachTypeId | null => (rows.about ? coachTypeOf({ ...typeFacts(rows, 'Owner', 0, now), corrected: null }) : null);
