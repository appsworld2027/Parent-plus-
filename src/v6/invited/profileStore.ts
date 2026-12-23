// Reads and saves the coach's own profile with the requests the app already has. Screens stay free of database calls.
// Saving writes the whole row, so everything this screen does not show is read first and sent back (review P267): nothing is lost.
import { supabase } from '../../auth/client';
import type { SetupValues } from '../../onboarding/SetupSteps';
import type { ProfileStepOk } from '../../onboarding/wizard';

/** hiddenOther: an earlier "Other" subject is saved but not shown here. */
export type Known = Partial<SetupValues> & { hiddenOther?: boolean };
export type ProfileStore = { load: () => Promise<Known | null>; save: (p: ProfileStepOk) => Promise<boolean> };
type Answer = PromiseLike<{ data: unknown; error: unknown }>;
export type ProfileClient = {
  auth: { getSession: () => Promise<{ data: { session: { user: { id: string } } | null } }> };
  rpc: (name: string, args: Record<string, unknown>) => Answer;
  from: (table: string) => {
    select: (columns: string) => { eq: (column: string, value: string) => { maybeSingle: () => Answer } };
    update: (values: Record<string, unknown>) => { eq: (column: string, value: string) => PromiseLike<{ error: unknown }> };
  };
};
const MISSING_FN = new Set(['PGRST202', '42883']);
const code = (error: unknown) => String((error as { code?: string }).code);
type Saved = { gender: 'M' | 'F' | null; expertise: string[] | null; phone: string | null; class_name: string | null; call_name?: string | null; role_kind?: 'teacher' | 'owner' | 'both' | null; phone_e164?: string | null };
const BASE = 'gender,expertise,phone,class_name';
/** The earlier screens' "Other" comes with typed text. This screen has no field for it, so it is kept but not shown. */
const OLD_OTHER = 'other';

/** The saved row (null: none yet). Throws when it cannot be read, so nothing is ever written over an unknown row. */
async function row(db: ProfileClient, uid: string): Promise<Saved | null> {
  const read = (columns: string) => db.from('coach_profile').select(columns).eq('user_id', uid).maybeSingle();
  let r = await read(`${BASE},call_name,role_kind,phone_e164`);
  if (r.error && code(r.error) === '42703') r = await read(BASE); // the extra columns ship with their own candidate
  if (r.error) throw r.error;
  return r.data as Saved | null;
}

export function profileStore(client: ProfileClient | null): ProfileStore {
  const me = async () => (await client?.auth.getSession())?.data.session?.user.id ?? null;
  return {
    async load() {
      const uid = await me(); if (!uid) return null;
      // A row that cannot be read is an error, never an empty profile: saving over it would replace what was there.
      const [r, p] = await Promise.all([row(client!, uid), client!.from('profiles').select('display_name').eq('id', uid).maybeSingle()]);
      if (p.error) throw p.error;
      const name = (p.data as { display_name?: string } | null)?.display_name ?? '';
      return { owner: name === 'Teacher' ? '' : name, callName: r?.call_name ?? '', gender: r?.gender ?? '', expertise: (r?.expertise ?? []).filter(code => code !== OLD_OTHER), hiddenOther: !!r?.expertise?.includes(OLD_OTHER) };
    },
    async save(p) {
      const uid = await me(); if (!uid) return false;
      try {
        const old = await row(client!, uid);
        const expertise = old?.expertise?.includes(OLD_OTHER) && p.expertise.length < 3 ? [...p.expertise, OLD_OTHER] : p.expertise;
        const stored = await client!.rpc('save_coach_profile', { p_gender: p.gender, p_expertise: expertise, p_phone: old?.phone ?? null, p_class_name: old?.class_name ?? null, p_lat: null, p_lng: null });
        if (stored.error && !MISSING_FN.has(code(stored.error))) return false;
        const extras = await client!.rpc('save_coach_profile_extras', { p_role_kind: old?.role_kind ?? p.role, p_call_name: p.callName, p_phone_e164: old?.phone_e164 ?? null });
        if (extras.error && !MISSING_FN.has(code(extras.error))) return false;
        return !(await client!.from('profiles').update({ display_name: p.name }).eq('id', uid)).error;
      } catch { return false; }
    },
  };
}
export const supabaseProfileStore: ProfileStore = profileStore(supabase as unknown as ProfileClient | null);
