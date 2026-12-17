// Persona service (W2.6; requirements 16.01, 1.05, 1.10, 2.08, 2.10). The only file in src/persona that talks to the
// database: reads coach_persona (owner-only RLS) and writes through the coach_persona_save RPC. Mapping only; the rules
// live in derive.ts and declared.ts. Candidate SQL: supabase/candidates/202612131800_coach_persona.sql (not applied yet).
import { derivePersona, type Persona, type PersonaInput, type PersonaOverrides } from './derive';
import { declaredCoachType, declaredTeachingFields, patchError, type NameContext, prefsOf, storedToOverrides, type DeclaredCoachType, type TeachingFields, type PersonaPatch, type PersonaPrefs, type StoredPersona } from './declared';

type Res = { data: unknown; error: { message?: string } | null };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<Res> };
type Builder = { select(c: string): Builder; eq(c: string, v: unknown): Builder; maybeSingle(): PromiseLike<Res> };
export type ReadClient = { from: (table: string) => unknown };
export type PersonaClient = RpcLike & ReadClient;
export type SaveResult = { ok: true } | { ok: false; error: string };
export type LoadedPersona = { persona: Persona | null; declaredCoachType: DeclaredCoachType | null; teaching: TeachingFields; prefs: PersonaPrefs; error?: string };

export const PERSONA_COLUMNS = 'display_name,avatar,theme_key,coach_type,language,prefs';

// Contract (MODULE-CONTRACTS module 1): loadPersona(client, userId). `base` is what derivePersona needs (batches, role,
// profile name); without it the persona is derived from nothing (general). One read also returns prefs for the
// personalisedSpace flag and card dismissals. A failed read returns persona null so the app keeps the V4 look.
export async function loadPersona(client: ReadClient, userId: string, base: Omit<PersonaInput, 'overrides'> = { batches: [] }): Promise<LoadedPersona> {
  try {
    const r = await (client.from('coach_persona') as Builder).select(PERSONA_COLUMNS).eq('user_id', userId).maybeSingle();
    if (r.error) return { persona: null, declaredCoachType: null, teaching: declaredTeachingFields(null), prefs: {}, error: 'Could not load your look.' };
    const row = (r.data ?? null) as StoredPersona | null;
    const prefs = prefsOf(row);
    return { persona: derivePersona({ ...base, overrides: storedToOverrides(row) }), declaredCoachType: declaredCoachType(prefs), teaching: declaredTeachingFields(prefs), prefs };
  } catch {
    return { persona: null, declaredCoachType: null, teaching: declaredTeachingFields(null), prefs: {}, error: 'Could not load your look.' };
  }
}

export async function savePersonaPatch(client: RpcLike, patch: PersonaPatch, names?: NameContext): Promise<SaveResult> {
  const bad = patchError(patch, names);
  if (bad) return { ok: false, error: bad };
  const clean: PersonaPatch = { ...patch };
  if (typeof clean.displayName === 'string') clean.displayName = clean.displayName.trim();
  try {
    const r = await client.rpc('coach_persona_save', { patch: clean });
    return r.error ? { ok: false, error: 'Could not save. Try again.' } : { ok: true };
  } catch {
    return { ok: false, error: 'Could not save. Try again.' };
  }
}

// Contract: savePersona(client, overrides, names?). Stores only the fields given. A display name needs the name context
// (roster + profile name, QA #477); without it the display name is refused (fail closed).
export function savePersona(client: RpcLike, overrides: PersonaOverrides, names?: NameContext): Promise<SaveResult> {
  return savePersonaPatch(client, { ...overrides }, names);
}

// Contract: resetPersona(client, field). "Reset to suggested" for one field (1.10).
export async function resetPersona(client: RpcLike, field: keyof PersonaOverrides): Promise<{ ok: boolean; error?: string }> {
  return savePersonaPatch(client, { [field]: null });
}

// W2.14: store the declared coach type (null clears it). Never inferred.
export function saveDeclaredCoachType(client: RpcLike, type: DeclaredCoachType | null): Promise<SaveResult> {
  return savePersonaPatch(client, { declaredCoachType: type });
}

// "Reset everything to suggested": every stored look value and the declared coach type. Other prefs (flag) stay.
export const RESET_ALL: PersonaPatch = { displayName: null, avatar: null, themeKey: null, coachType: null, primary: null, declaredCoachType: null, originalLook: null };
export function resetAllPersona(client: RpcLike): Promise<SaveResult> {
  return savePersonaPatch(client, RESET_ALL);
}

export function setOriginalLook(client: RpcLike, on: boolean): Promise<SaveResult> {
  return savePersonaPatch(client, { originalLook: on ? true : null });
}

// QA #477 round 2: the display-name check's context, loaded in one place. roster = every learner of the academy; profileName =
// the coach's provider_profiles.name, the same source the server exempts (candidate 1831). Any failed read returns null, so
// callers do not open the settings screen (fail closed: the child check is never silently off).
type ListBuilder = { select(c: string): ListBuilder; eq(c: string, v: unknown): ListBuilder & PromiseLike<Res>; maybeSingle(): PromiseLike<Res> };
export async function loadNameContext(client: ReadClient, userId: string, academyId: string): Promise<NameContext | null> {
  try {
    const [students, profile] = await Promise.all([
      (client.from('students') as ListBuilder).select('name').eq('academy_id', academyId),
      (client.from('provider_profiles') as ListBuilder).select('name').eq('user_id', userId).maybeSingle(),
    ]);
    if (students.error || profile.error || !Array.isArray(students.data)) return null;
    const roster = (students.data as { name?: unknown }[]).map(r => (typeof r.name === 'string' ? r.name : '')).filter(Boolean);
    const name = (profile.data as { name?: unknown } | null)?.name;
    return { roster, profileName: typeof name === 'string' ? name.trim() : '' };
  } catch {
    return null;
  }
}

