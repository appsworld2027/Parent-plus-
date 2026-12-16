// Requirements 1.01, 1.04–1.06, 1.10 (docs/product/coach-v4plus/03-MODULE-SPECS.md, module M1).
// D-V4P-14: an admin manages someone else's academy, so counts as academy-employed.
// The persona is derived from what the coach already gave us; nothing is a required form. Declared overrides win.
import { classifyExpertise, getPack, type AccentKey, type PackCode } from '../curriculum';
import type { Language } from '../identity';

export type AvatarStyle = 'neutral' | 'female' | 'male';
export type CoachType = 'independent' | 'academy_owner' | 'academy_employed';
export type Provenance = 'declared' | 'observed' | 'inferred';
export type Persona = {
  displayName: string; expertise: PackCode[]; primary: PackCode; specialisations: string[];
  batchExpertise: Record<string, PackCode>; coachType: CoachType;
  avatar: { style: AvatarStyle; prop: string }; themeKey: AccentKey; language: Language;
  provenance: Record<'displayName' | 'expertise' | 'coachType' | 'avatar' | 'themeKey', Provenance>;
};
export type PersonaOverrides = Partial<Pick<Persona, 'displayName' | 'avatar' | 'themeKey' | 'coachType' | 'primary' | 'language'>>;
export type PersonaInput = {
  profileName?: string | null; activityText?: string | null;
  batches: { id: string; name: string; archived_at: string | null }[];
  role?: 'owner' | 'admin' | 'coach' | 'assistant'; hasStaff?: boolean; overrides?: PersonaOverrides;
};

const firstName = (name?: string | null) => (name ?? '').trim().split(/\s+/)[0] ?? '';

export function derivePersona(input: PersonaInput): Persona {
  const active = input.batches.filter(b => !b.archived_at);
  const fromProfile = classifyExpertise(input.activityText ?? '');
  const batchExpertise: Record<string, PackCode> = {};
  const specialisations: string[] = [];
  const counts = new Map<PackCode, { n: number; first: number }>();
  active.forEach((b, i) => {
    const c = classifyExpertise(b.name);
    const code = c.code === 'general' && fromProfile.code !== 'general' ? fromProfile.code : c.code;
    batchExpertise[b.id] = code;
    if (c.specialisation && !specialisations.includes(c.specialisation)) specialisations.push(c.specialisation);
    const seen = counts.get(code); counts.set(code, seen ? { n: seen.n + 1, first: seen.first } : { n: 1, first: i });
  });
  if (fromProfile.specialisation && !specialisations.includes(fromProfile.specialisation)) specialisations.push(fromProfile.specialisation);
  if (!counts.size && fromProfile.code !== 'general') counts.set(fromProfile.code, { n: 1, first: 0 });
  // Known subjects first (by number of batches, then earliest batch); general only when nothing else is known.
  const ranked = [...counts.entries()].sort(([a, x], [b, y]) => Number(a === 'general') - Number(b === 'general') || y.n - x.n || x.first - y.first).map(([code]) => code);
  const expertise: PackCode[] = ranked.length ? ranked.filter(c => c !== 'general' || ranked.length === 1) : ['general'];
  const o = input.overrides ?? {};
  const primary = o.primary && expertise.includes(o.primary) ? o.primary : expertise[0];
  const pack = getPack(primary);
  const coachType: CoachType = input.role === 'coach' || input.role === 'assistant' || input.role === 'admin' ? 'academy_employed' : input.role === 'owner' && input.hasStaff ? 'academy_owner' : 'independent';
  return {
    displayName: (o.displayName ?? firstName(input.profileName)).trim().slice(0, 40),
    expertise, primary, specialisations, batchExpertise,
    coachType: o.coachType ?? coachType,
    avatar: o.avatar ?? { style: 'neutral', prop: pack.avatarProps[0] },
    themeKey: o.themeKey ?? pack.theme.accent,
    language: input.overrides?.language ?? 'en',
    provenance: {
      displayName: o.displayName !== undefined ? 'declared' : 'inferred',
      expertise: 'inferred',
      coachType: o.coachType ? 'declared' : 'inferred',
      avatar: o.avatar ? 'declared' : 'inferred',
      themeKey: o.themeKey ? 'declared' : 'inferred',
    },
  };
}
