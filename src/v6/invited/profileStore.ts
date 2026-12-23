// Reads and saves the coach's own profile with the requests the app already has. Screens stay free of database calls.
import { supabase } from '../../auth/client';
import type { SetupValues } from '../../onboarding/SetupSteps';
import type { ProfileStepOk } from '../../onboarding/wizard';

export type ProfileStore = { load: () => Promise<Partial<SetupValues> | null>; save: (p: ProfileStepOk) => Promise<boolean> };
const MISSING_FN = new Set(['PGRST202', '42883']);

async function me(): Promise<string | null> { return (await supabase?.auth.getSession())?.data.session?.user.id ?? null; }
/** The saved row, so saving again never wipes a phone number already given. */
async function row(uid: string) { return (await supabase!.from('coach_profile').select('gender,expertise,phone').eq('user_id', uid).maybeSingle()).data as { gender: 'M' | 'F' | null; expertise: string[] | null; phone: string | null } | null; }

export const supabaseProfileStore: ProfileStore = {
  async load() {
    const uid = await me(); if (!uid) return null;
    const [r, p] = await Promise.all([row(uid).catch(() => null), supabase!.from('profiles').select('display_name').eq('id', uid).maybeSingle()]);
    const name = (p.data as { display_name?: string } | null)?.display_name ?? '';
    return { owner: name === 'Teacher' ? '' : name, gender: r?.gender ?? '', expertise: r?.expertise ?? [] };
  },
  async save(p) {
    const uid = await me(); if (!uid) return false;
    const old = await row(uid).catch(() => null);
    const stored = await supabase!.rpc('save_coach_profile', { p_gender: p.gender, p_expertise: p.expertise, p_phone: old?.phone ?? null, p_class_name: null, p_lat: null, p_lng: null });
    if (stored.error && !MISSING_FN.has(String((stored.error as { code?: string }).code))) return false;
    try { await supabase!.rpc('save_coach_profile_extras', { p_role_kind: p.role, p_call_name: p.callName, p_phone_e164: null }); } catch { /* extras candidate not applied */ }
    return !(await supabase!.from('profiles').update({ display_name: p.name }).eq('id', uid)).error;
  },
};
