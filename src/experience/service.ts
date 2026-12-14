// Experience service (W2.6; requirement 3.13 Dismiss and personalise cards). Stores card dismissals in
// coach_persona.prefs.dismissed through the persona service's single write path (coach_persona_save). The rule
// ("Not now" 7 days, "Show fewer like this" 30 days, class work cannot be hidden) is dismissCard in decide.ts.
// The caller passes `now`; nothing here reads the clock. Fail safe: if a read or save fails, cards stay visible.
import { loadPersona, savePersonaPatch, type PersonaClient, type PersonaPrefs } from '../persona';
import { dismissCard } from './decide';
import type { Behaviour, CardType, DismissMode } from './types';

type Dismissal = Behaviour['dismissed'][number];
const CARD_TYPES: CardType[] = ['celebration', 'nextClass', 'addStudents', 'tryThis', 'roadmap', 'page', 'insight', 'identity', 'possibilities'];
const STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const MAX = 20;

// Valid, still-active dismissals from stored prefs; anything malformed or unknown is dropped (the card shows).
export function dismissalsFromPrefs(prefs: PersonaPrefs | null | undefined, now: Date): Dismissal[] {
  const list = prefs && typeof prefs === 'object' ? (prefs as { dismissed?: unknown }).dismissed : undefined;
  if (!Array.isArray(list)) return [];
  return list.filter((d): d is Dismissal => !!d && typeof d === 'object' && CARD_TYPES.includes((d as Dismissal).card)
    && typeof (d as Dismissal).until === 'string' && STAMP.test((d as Dismissal).until) && Date.parse((d as Dismissal).until) > now.getTime()).slice(0, MAX);
}

export async function loadDismissals(client: PersonaClient, userId: string, now: Date): Promise<{ ok: boolean; dismissed: Dismissal[]; error?: string }> {
  const r = await loadPersona(client, userId);
  if (r.error) return { ok: false, dismissed: [], error: r.error };
  return { ok: true, dismissed: dismissalsFromPrefs(r.prefs, now) };
}

// Hide a card and store the choice. On any failure the old behaviour is returned, so the card stays.
export async function saveDismissal(client: PersonaClient | Pick<PersonaClient, 'rpc'>, behaviour: Behaviour, card: CardType, mode: DismissMode, now: Date): Promise<{ ok: boolean; behaviour: Behaviour; error?: string }> {
  let next: Behaviour;
  try { next = dismissCard(behaviour, card, mode, now); } catch (e) { return { ok: false, behaviour, error: (e as Error).message }; }
  const dismissed = next.dismissed.filter(d => Date.parse(d.until) > now.getTime()).slice(-MAX);
  const saved = await savePersonaPatch(client, { dismissed });
  return saved.ok ? { ok: true, behaviour: { ...next, dismissed } } : { ok: false, behaviour, error: 'Could not save. The card stays for now.' };
}
