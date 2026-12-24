// Requirements 1.05 (W2.14), 1.10, 16.01 (docs/product/coach-v4plus/03-MODULE-SPECS.md, module M1). Pure: no I/O, no clock.
// coach_persona stores only what the coach declared or edited; this file maps the stored row back to PersonaOverrides
// for derivePersona and reads the declared coach type. Anything malformed is ignored, so the value stays suggested.
import type { AccentKey, PackCode } from '../curriculum';
import { PUBLIC_TEXT_MESSAGES, learnerTokens, validatePublic } from '../coachpage';
import { namesAChild } from '../shared/childNames';
import type { AvatarStyle, CoachType, PersonaOverrides } from './derive';
import { LANGUAGES, type Language } from '../identity';

// W2.14: the five coach types of the V4+ prototype, in its order. Declared by the coach only; never inferred.
export const DECLARED_COACH_TYPES = ['independent', 'home_tutor', 'part_time', 'academy_owner', 'academy_coach'] as const;
export type DeclaredCoachType = (typeof DECLARED_COACH_TYPES)[number];
// Prototype copy (COACH_TYPES and COACH_TYPE_NOTE in the V4+ prototype), word for word.
export const COACH_TYPE_LABELS: Record<DeclaredCoachType, string> = {
  independent: 'Independent tutor', home_tutor: 'Home tutor', part_time: 'Part-time coach', academy_owner: 'Academy owner', academy_coach: 'Academy coach',
};
export const COACH_TYPE_NOTES: Record<DeclaredCoachType, string> = {
  independent: 'Your own page and identity are yours to publish.',
  home_tutor: 'You travel to learners: we add travel time between homes.',
  part_time: 'Your classes fit around other work: we keep Today short.',
  academy_owner: 'You manage the academy page and your team.',
  academy_coach: 'Your academy manages the public page; your teaching studio is yours.',
};

// VIS-B (1.10, 1.07): the prototype's Style, Age group and Teaching mode. Declared by the coach only, optional (null = "Not set
// (neutral)"), stored in prefs. PRESENTATION ONLY: nothing here feeds derivePersona, theme, content selection, safety age bands or
// pricing (age bands for plans stay with the curriculum safety rules). No child data.
export const TEACH_STYLES = ['playful', 'structured', 'calm', 'energetic'] as const;
export const AGE_GROUPS = ['3_5', '5_7', '6_8', '8_12', '13_plus', 'mixed'] as const;
export const TEACHING_MODES = ['at_home', 'learner_home', 'studio', 'online', 'hybrid'] as const;
export type TeachStyle = (typeof TEACH_STYLES)[number];
export type AgeGroup = (typeof AGE_GROUPS)[number];
export type TeachingMode = (typeof TEACHING_MODES)[number];
export type TeachingFields = { teachStyle: TeachStyle | null; ageGroup: AgeGroup | null; teachingMode: TeachingMode | null };
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

export type PersonaPrefs = Record<string, unknown>;
export type StoredPersona = { display_name?: unknown; avatar?: unknown; theme_key?: unknown; coach_type?: unknown; language?: unknown; prefs?: unknown };

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const isDeclaredCoachType = (v: unknown): v is DeclaredCoachType => typeof v === 'string' && (DECLARED_COACH_TYPES as readonly string[]).includes(v);

// The typed reader for the declared type. Not wired yet: coachModel in src/experience/context.ts is still inferred from
// the role; lane L1 maps this reader into the context (CoachContext.coachVariant) in M1. null = not declared.
export function declaredCoachType(prefs: PersonaPrefs | null | undefined): DeclaredCoachType | null {
  return isObject(prefs) && isDeclaredCoachType(prefs.coachType) ? prefs.coachType : null;
}

// 2.10: "Return to original V4 look" is a stored choice; the personalised values are kept so the coach can switch back.
export function prefersOriginalLook(prefs: PersonaPrefs | null | undefined): boolean {
  return isObject(prefs) && prefs.originalLook === true;
}

export function declaredTeachingFields(prefs: PersonaPrefs | null | undefined): TeachingFields {
  const p = isObject(prefs) ? prefs : {};
  return { teachStyle: oneOf(TEACH_STYLES, p.teachStyle) ? p.teachStyle : null, ageGroup: oneOf(AGE_GROUPS, p.ageGroup) ? p.ageGroup : null, teachingMode: oneOf(TEACHING_MODES, p.teachingMode) ? p.teachingMode : null };
}

// FB18 lane C: "Make it yours" is saved once with Save. profileSaved is the persisted flag the home page reads to show the pencil
// instead of the "Make it yours" button; languages are the languages the coach teaches in (several, all listed). Presentation only.
export const SPOKEN_LANGUAGES = [
  { code: 'en', label: 'English' }, { code: 'hi', label: 'Hindi' }, { code: 'bn', label: 'Bengali' }, { code: 'mr', label: 'Marathi' },
  { code: 'te', label: 'Telugu' }, { code: 'ta', label: 'Tamil' }, { code: 'gu', label: 'Gujarati' }, { code: 'ur', label: 'Urdu' },
  { code: 'kn', label: 'Kannada' }, { code: 'or', label: 'Odia' }, { code: 'ml', label: 'Malayalam' }, { code: 'pa', label: 'Punjabi' }, { code: 'as', label: 'Assamese' },
] as const;
export type SpokenLanguage = (typeof SPOKEN_LANGUAGES)[number]['code'];
const SPOKEN_CODES: readonly string[] = SPOKEN_LANGUAGES.map(l => l.code);
const isSpoken = (v: unknown): v is SpokenLanguage => typeof v === 'string' && SPOKEN_CODES.includes(v);
export function profileSaved(prefs: PersonaPrefs | null | undefined): boolean { return isObject(prefs) && prefs.profileSaved === true; }
export function declaredLanguages(prefs: PersonaPrefs | null | undefined): SpokenLanguage[] {
  const l = isObject(prefs) ? prefs.languages : null;
  return Array.isArray(l) ? [...new Set(l.filter(isSpoken))] : [];
}

export const prefsOf = (row: StoredPersona | null | undefined): PersonaPrefs => (row && isObject(row.prefs) ? row.prefs : {});

const ACCENT_KEYS: AccentKey[] = ['peach', 'lavender', 'mint', 'gold', 'rose', 'sky'];
const AVATAR_STYLES: AvatarStyle[] = ['neutral', 'female', 'male'];
const COACH_TYPES: CoachType[] = ['independent', 'academy_owner', 'academy_employed'];
const PACK_CODES: PackCode[] = ['drawing', 'phonetics', 'gymnastics', 'general'];
export const NAME_MAX = 40;

export function storedToOverrides(row: StoredPersona | null | undefined): PersonaOverrides {
  if (!row) return {};
  const o: PersonaOverrides = {};
  const name = typeof row.display_name === 'string' ? row.display_name.trim() : '';
  if (name) o.displayName = name.slice(0, NAME_MAX);
  const a = row.avatar;
  if (isObject(a) && AVATAR_STYLES.includes(a.style as AvatarStyle) && typeof a.prop === 'string' && a.prop) o.avatar = { style: a.style as AvatarStyle, prop: a.prop };
  if (ACCENT_KEYS.includes(row.theme_key as AccentKey)) o.themeKey = row.theme_key as AccentKey;
  if (COACH_TYPES.includes(row.coach_type as CoachType)) o.coachType = row.coach_type as CoachType;
  // 1.09: only the exact supported codes count; anything else leaves the default (English).
  if (typeof row.language === 'string' && (LANGUAGES as readonly string[]).includes(row.language)) o.language = row.language as Language;
  const primary = prefsOf(row).primary;
  if (PACK_CODES.includes(primary as PackCode)) o.primary = primary as PackCode;
  return o;
}

// The patch coach_persona_save accepts. A null value resets that field to suggested.
export type PersonaPatch = {
  displayName?: string | null; avatar?: { style: AvatarStyle; prop: string } | null; themeKey?: AccentKey | null;
  coachType?: CoachType | null; primary?: PackCode | null; language?: Language | null; declaredCoachType?: DeclaredCoachType | null;
  dismissed?: { card: string; until: string }[] | null; originalLook?: true | null;
  celebratedAt?: string | null; lastSeenAt?: string | null;
  teachStyle?: TeachStyle | null; ageGroup?: AgeGroup | null; teachingMode?: TeachingMode | null;
  profileSaved?: true | null; languages?: SpokenLanguage[] | null;
};

// celebratedAt / lastSeenAt: ISO timestamps (at most 32 characters), as the database checks.
// A full ISO 8601 instant with a zone (Z or ±hh:mm up to 15:59), a real calendar date (years 1970-2999) and a real time
// (hours 00-23, minutes and seconds 00-59); nothing after it. The database
// checks the same (candidate 1800, coach_private.persona_stamp_ok). P126 follow-up on #447.
const ISO = /^((?:19[7-9]|2\d\d)\d)-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.\d{1,6})?)?(?:Z|[+-](0\d|1[0-5]):([0-5]\d))$/;
export function isStampText(v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 32) return false;
  const m = ISO.exec(v);
  if (!m) return false;
  const [y, mo, d, h, mi, se = "0", zh = "0", zm = "0"] = m.slice(1);
  if (+h > 23 || +mi > 59 || +se > 59 || +zh > 23 || +zm > 59) return false;
  const day = new Date(Date.UTC(+y, +mo - 1, +d));
  return day.getUTCFullYear() === +y && day.getUTCMonth() === +mo - 1 && day.getUTCDate() === +d && !Number.isNaN(Date.parse(v));
}

// Display name checks need the coach's learners (roster) and the coach's own account/profile name: the profile-name tokens are
// exempt from the child check (QA #477, D-V4P-L3-09), nothing else is. Without this context a display name is refused (fail closed).
export type NameContext = { roster: string[]; profileName: string };
export const DISPLAY_NAME_CONTACT = 'Your display name cannot include phone numbers, emails, handles or links.';
function displayNameError(name: string, ctx: NameContext): string | null {
  const own = new Set(learnerTokens(ctx.profileName ? [ctx.profileName] : []));
  const e = validatePublic(name, { learnerTokens: learnerTokens(ctx.roster).filter(t => !own.has(t)), coachIdentity: '' })
    // The rule for families too, without the children whose every name part is the coach's own (coach_persona_name_check, 202612231991).
    ?? (namesAChild(name, ctx.roster.filter(n => learnerTokens([n]).some(t => !own.has(t))), ctx.profileName) ? { kind: 'child' as const, message: PUBLIC_TEXT_MESSAGES.child } : null);
  return !e ? null : e.kind === 'contact' ? DISPLAY_NAME_CONTACT : e.message;
}

// Client-side checks before any call (the database checks again). Returns the error text, or null when the patch is fine.
export function patchError(patch: PersonaPatch, names?: NameContext): string | null {
  const keys = Object.keys(patch) as (keyof PersonaPatch)[];
  if (!keys.length) return 'Nothing to save.';
  if (patch.displayName != null && (!patch.displayName.trim() || patch.displayName.trim().length > NAME_MAX)) return 'Enter a name of 1 to 40 characters.';
  // The display name can reach parents and the public: the shared public-text validator decides (no contact, claim or child name).
  if (patch.displayName != null) { if (!names || !Array.isArray(names.roster)) return 'Could not check this name. Try again.'; const e = displayNameError(patch.displayName.trim(), names); if (e) return e; }
  if (patch.avatar != null && (!AVATAR_STYLES.includes(patch.avatar.style) || !patch.avatar.prop || patch.avatar.prop.length > NAME_MAX)) return 'Choose an avatar style and prop.';
  if (patch.themeKey != null && !ACCENT_KEYS.includes(patch.themeKey)) return 'Choose one of the themes.';
  if (patch.coachType != null && !COACH_TYPES.includes(patch.coachType)) return 'Choose one of the coach types.';
  if (patch.primary != null && !PACK_CODES.includes(patch.primary)) return 'Choose one of your subjects.';
  if (patch.language != null && !(LANGUAGES as readonly string[]).includes(patch.language)) return 'Choose English or Hindi.';
  if (patch.declaredCoachType != null && !isDeclaredCoachType(patch.declaredCoachType)) return 'Choose one of the five coach types.';
  if (patch.teachStyle != null && !oneOf(TEACH_STYLES, patch.teachStyle)) return 'Choose one of the teaching styles.';
  if (patch.ageGroup != null && !oneOf(AGE_GROUPS, patch.ageGroup)) return 'Choose one of the age groups.';
  if (patch.teachingMode != null && !oneOf(TEACHING_MODES, patch.teachingMode)) return 'Choose one of the teaching modes.';
  if (patch.profileSaved != null && patch.profileSaved !== true) return 'Unknown profile flag.';
  if (patch.languages != null && (!Array.isArray(patch.languages) || !patch.languages.length || patch.languages.length > SPOKEN_LANGUAGES.length || !patch.languages.every(isSpoken))) return 'Choose at least one language from the list.';
  if ((patch.celebratedAt != null && !isStampText(patch.celebratedAt)) || (patch.lastSeenAt != null && !isStampText(patch.lastSeenAt))) return 'Unknown time.';
  return null;
}
