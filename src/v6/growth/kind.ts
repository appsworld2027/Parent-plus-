// The coach's type (V6-R-36): worked out from the signed-in role and whether others teach in the academy, never asked. An owner can correct it in Settings.
// Menu and Settings say the same because both read it here; so can the content picker.
import { loadPersona, type DeclaredCoachType } from '../../persona';
import type { MenuRole } from '../../ui/menuRows';
import type { CoachTypeId } from '../../curriculum';
import { academyMembers } from './academyRead';

/** What a coach is called, from what Today worked out. A stage a coach passes through (new, returning, a timetable just brought in) is no name: they stay an independent coach. */
const NAMED = ['home_tutor', 'part_time', 'multi_batch', 'full_time', 'multi_location'] as const satisfies readonly CoachTypeId[];
export type CoachKind = DeclaredCoachType | 'academy_admin' | typeof NAMED[number];
export type Kind = { kind: CoachKind; /** What the app says without a correction. */ worked: CoachKind; /** The owner chose it in Settings. */ corrected: boolean };
export const KIND_WORDS = { independent: 'menu.independent-coach', home_tutor: 'menu.home-tutor', part_time: 'menu.part-time-coach', academy_owner: 'menu.academy-owner', academy_coach: 'menu.invited-coach', academy_admin: 'menu.academy-administrator', multi_batch: 'menu.multi-batch-coach', full_time: 'menu.full-time-coach', multi_location: 'menu.multi-location-coach' } as const satisfies Record<CoachKind, string>;
export const OWNER_KINDS = ['independent', 'home_tutor', 'part_time', 'academy_owner'] as const satisfies readonly DeclaredCoachType[];
export type OwnerKind = typeof OWNER_KINDS[number];

export const workedOut = (role: MenuRole, staff: boolean, guess: CoachTypeId | null = null): CoachKind => role === 'Admin' ? 'academy_admin' : role === 'Coach' ? 'academy_coach' : staff ? 'academy_owner' : NAMED.find(n => n === guess) ?? 'independent';
/** In somebody else's academy the owner there decides the role, so a correction counts only in the coach's own. */
export const kindOf = (role: MenuRole, staff: boolean, corrected: DeclaredCoachType | null, guess: CoachTypeId | null = null): CoachKind => role === 'Owner' && OWNER_KINDS.some(k => k === corrected) ? corrected! : workedOut(role, staff, guess);
/** What an owner may choose: V6-R-36's four, and what was worked out, so there is always a way back to it. */
export const choicesFor = (worked: CoachKind): CoachKind[] => (OWNER_KINDS.some(k => k === worked) ? [...OWNER_KINDS] : [...OWNER_KINDS, worked]);
/** Any of the four is kept as the coach's own answer, also when the app says the same today: a guess may change, a choice may not. The extra chip, a type that is none of the four, takes the answer back (null). */
export const toStore = (choice: CoachKind): OwnerKind | null => OWNER_KINDS.find(k => k === choice) ?? null;

type Client = { from: (table: string) => unknown } & NonNullable<Parameters<typeof academyMembers>[0]>;
export async function loadKind(user: string, academy: string, role: MenuRole, client: Client | null, guess: CoachTypeId | null = null): Promise<Kind> {
  if (role !== 'Owner') { const kind = workedOut(role, true); return { kind, worked: kind, corrected: false }; }
  if (!client) throw new Error('Client unavailable');
  const [members, saved] = await Promise.all([academyMembers(client, academy), loadPersona(client, user)]);
  if (!members || saved.error) throw new Error('Coach type could not be read');
  const staff = members.some(m => m.role !== 'owner');
  return { kind: kindOf(role, staff, saved.declaredCoachType, guess), worked: workedOut(role, staff, guess), corrected: OWNER_KINDS.some(k => k === saved.declaredCoachType) };
}
