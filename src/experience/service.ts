// Experience service (W2.6; requirement 3.13 Dismiss and personalise cards). Stores card dismissals in
// coach_persona.prefs.dismissed through the persona service's single write path (coach_persona_save). The rule
// ("Not now" 7 days, "Show fewer like this" 30 days, class work cannot be hidden) is dismissCard in decide.ts.
// The caller passes `now` (only loadFirstTaughtAt defaults it). Fail safe: if a read or save fails, cards stay visible.
import { isStampText, loadPersona, savePersonaPatch, type PersonaClient, type PersonaPrefs } from '../persona';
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

// M1 lifecycle (for lane L1's context builder): the behaviour stored with the persona. Malformed times are left out.
export function behaviourFromPrefs(prefs: PersonaPrefs | null | undefined, now: Date): Pick<Behaviour, 'dismissed' | 'celebratedAt' | 'lastSeenAt'> {
  const p = prefs && typeof prefs === 'object' ? prefs as { celebratedAt?: unknown; lastSeenAt?: unknown } : {};
  return {
    dismissed: dismissalsFromPrefs(prefs, now),
    ...(isStampText(p.celebratedAt) ? { celebratedAt: p.celebratedAt } : {}),
    ...(isStampText(p.lastSeenAt) ? { lastSeenAt: p.lastSeenAt } : {}),
  };
}

async function markTime(client: Pick<PersonaClient, 'rpc'>, key: 'celebratedAt' | 'lastSeenAt', now: Date): Promise<{ ok: boolean }> {
  if (Number.isNaN(now.getTime())) return { ok: false };
  try { return { ok: (await savePersonaPatch(client, { [key]: now.toISOString() })).ok }; } catch { return { ok: false }; }
}
// The first-class celebration was shown at `now`. Fail safe: a failed save returns ok:false (it may show again).
export const markCelebrated = (client: Pick<PersonaClient, 'rpc'>, now: Date) => markTime(client, 'celebratedAt', now);
// The coach opened the app at `now` (feeds "returning" after 14 days unused). Fail safe.
export const markSeen = (client: Pick<PersonaClient, 'rpc'>, now: Date) => markTime(client, 'lastSeenAt', now);

type SessionQuery = { select(c: string): SessionQuery; eq(c: string, v: unknown): SessionQuery; neq(c: string, v: unknown): SessionQuery;
  lte(c: string, v: unknown): SessionQuery; order(c: string, o: { ascending: boolean }): SessionQuery; limit(n: number): PromiseLike<{ data: unknown; error: unknown }> };
// When the coach first taught: the earliest non-cancelled class that has ended by `now`. One row; class_sessions RLS
// scopes it to the caller. null = not taught yet. `now` defaults to the current time (this is a service file).
export async function loadFirstTaughtAt(client: { from: (t: string) => unknown }, academyId: string, now: Date = new Date()): Promise<{ ok: boolean; firstTaughtAt: string | null; error?: string }> {
  try {
    const r = await (client.from('class_sessions') as SessionQuery).select('ends_at').eq('academy_id', academyId).neq('status', 'cancelled')
      .lte('ends_at', now.toISOString()).order('ends_at', { ascending: true }).limit(1);
    if (r.error) return { ok: false, firstTaughtAt: null, error: 'Could not load your classes.' };
    const v = Array.isArray(r.data) && r.data.length ? (r.data[0] as { ends_at?: unknown }).ends_at : null;
    const iso = v instanceof Date ? v.toISOString() : typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null;
    return { ok: true, firstTaughtAt: iso };
  } catch { return { ok: false, firstTaughtAt: null, error: 'Could not load your classes.' }; }
}
