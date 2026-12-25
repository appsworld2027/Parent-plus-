// Onboarding v2 W3 (A10, R13, R26): the inline "Teach at another academy too?" field. Pure helpers plus RPC wrappers with an injected client.
// The pasted text is untrusted: parseInvite (inviteParser.ts) keeps at most one own-domain token; the SERVER decides what the token means.
// Everything degrades quietly when the database candidate 202612211000 is not applied: invite_preview falls back to the existing preview_coach_invite,
// academy_lookup absent shows nothing. Response bodies are parsed by shape, never trusted.
import { shipped, type AppTextKey, type Words } from '../library';
import { inviteService } from '../spaces/links';
import { parseInvite } from './inviteParser';

type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();

export const LOOKUP_MIN_CHARS = 3;
export const LOOKUP_MAX_CHARS = 60;
const NOTES = {
  expired: 'a_invite.expired', used: 'a_invite.used', wrong: 'b_academy.invite-wrong', unavailable: 'b_academy.invite-not-available', foreign: 'b_academy.link-not-ours',
  notInvite: 'b_academy.link-without-invite', malformed: 'b_academy.code-looks-wrong', sentence: 'b_academy.paste-or-type', slow: 'b_academy.slow-down',
} as const satisfies Record<string, AppTextKey>;
export const inviteNote = (note: keyof typeof NOTES, t: Words = shipped): string => t(NOTES[note]);
/** The same notes as shipped with the app. */
export const INVITE_COPY = Object.fromEntries((Object.keys(NOTES) as (keyof typeof NOTES)[]).map(k => [k, inviteNote(k)])) as Record<keyof typeof NOTES, string>;

export type Classified =
  | { kind: 'idle' }
  | { kind: 'token'; token: string }
  | { kind: 'name'; query: string }
  | { kind: 'note'; message: string };

/** What the field holds: a link, a code, a whole WhatsApp message (all give one token), an academy name to look up, or a calm note. Never throws. */
export function classifyInput(raw: string, ownOrigin?: string, t: Words = shipped): Classified {
  const typed = typeof raw === 'string' ? raw : '';
  if (!typed.trim()) return { kind: 'idle' };
  const p = parseInvite(typed, { ownOrigin });
  if (p.kind === 'token' || p.kind === 'code') return { kind: 'token', token: p.token };
  if (p.kind === 'foreign') return { kind: 'note', message: inviteNote('foreign', t) };
  if (p.reason === 'no-invite') return { kind: 'note', message: inviteNote('notInvite', t) };
  if (p.reason === 'malformed') return { kind: 'note', message: inviteNote('malformed', t) };
  const q = collapse(typed);
  if (q.length < LOOKUP_MIN_CHARS) return { kind: 'idle' };
  if (q.length > LOOKUP_MAX_CHARS || /https?:\/\//i.test(q)) return { kind: 'note', message: inviteNote('sentence', t) };
  return { kind: 'name', query: q };
}

export type InvitePreview =
  | { status: 'valid'; academyName: string; area: string | null }
  | { status: 'expired' | 'used' | 'wrong' | 'unavailable' };

/** invite_preview when present; the older preview_coach_invite otherwise (it cannot tell expired from used, so a failure there is "unavailable"). */
export async function previewInvite(client: RpcLike | null | undefined, token: string): Promise<InvitePreview> {
  if (!client || !/^[0-9a-f]{64}$/.test(token)) return { status: 'unavailable' };
  try {
    const r = await client.rpc('invite_preview', { p_token: token });
    const d = r.data;
    if (!r.error && isObj(d) && typeof d.status === 'string') {
      if (d.status === 'valid') return text(d.academy_name) ? { status: 'valid', academyName: collapse(d.academy_name), area: text(d.area) ? collapse(d.area) : null } : { status: 'unavailable' };
      if (d.status === 'expired' || d.status === 'used' || d.status === 'wrong') return { status: d.status };
    }
  } catch { /* fall through to the older function */ }
  const old = await inviteService.preview(client, token);
  return old.ok ? { status: 'valid', academyName: old.academyName, area: null } : { status: 'unavailable' };
}

export type Lookup = { kind: 'idle' } | { kind: 'rows'; rows: { name: string; area: string }[] } | { kind: 'none' } | { kind: 'slow' };
/** academy_lookup: name and area only. Shorter than 3 characters sends nothing. A missing function, an error or an odd answer shows nothing. */
export async function lookupAcademies(client: RpcLike | null | undefined, query: string): Promise<Lookup> {
  const q = collapse(String(query ?? ''));
  if (!client || q.length < LOOKUP_MIN_CHARS || q.length > LOOKUP_MAX_CHARS) return { kind: 'idle' };
  try {
    const r = await client.rpc('academy_lookup', { p_query: q });
    if (r.error) return String((r.error as { code?: string }).code) === 'P0409' ? { kind: 'slow' } : { kind: 'none' };
    if (!Array.isArray(r.data)) return { kind: 'none' };
    const rows = r.data.filter(isObj).filter(x => text(x.name) && text(x.area)).slice(0, 10).map(x => ({ name: collapse(x.name as string), area: collapse(x.area as string) }));
    // An empty answer is a real "nothing found"; rows that cannot be read show nothing, the same as an error.
    return rows.length || !r.data.length ? { kind: 'rows', rows } : { kind: 'none' };
  } catch { return { kind: 'none' }; }
}

export type AcademyLink = { id: string; name: string };
/** The academies this coach teaches at now (my_academy_links). A missing function or an odd answer lists none. */
export async function activeAcademyLinks(client: RpcLike | null | undefined): Promise<AcademyLink[]> {
  if (!client) return [];
  try {
    const r = await client.rpc('my_academy_links');
    if (r.error || !Array.isArray(r.data)) return [];
    return r.data.filter(isObj).filter(x => x.status === 'active' && text(x.id) && text(x.academy_name)).map(x => ({ id: x.id as string, name: collapse(x.academy_name as string) }));
  } catch { return []; }
}
/** V6-ACT-26: the coach ends their own link; the server removes the access with it. False means nothing changed. */
export async function unlinkAcademy(client: RpcLike | null | undefined, id: string): Promise<boolean> {
  if (!client) return false;
  try { return !(await client.rpc('end_academy_link', { target_link: id })).error; } catch { return false; }
}

export type AcademyRequest = { name: string; area: string };
/** V6-ACT-25: the requests this coach has waiting. null means the database cannot take requests yet, so no Link button is offered. */
export async function academyRequests(client: RpcLike | null | undefined): Promise<AcademyRequest[] | null> {
  if (!client) return null;
  try {
    const r = await client.rpc('my_academy_link_requests');
    if (r.error || !Array.isArray(r.data)) return null;
    return r.data.filter(isObj).filter(x => text(x.academy_name) && text(x.area)).map(x => ({ name: collapse(x.academy_name as string), area: collapse(x.area as string) }));
  } catch { return null; }
}
/** Asks the academy shown in a search result. Nothing is joined until its owner approves. 'later': asked too often, or declined lately. 'needs-link': refused, for example because two academies look the same (QA-DEF-13489). */
export async function requestAcademyLink(client: RpcLike | null | undefined, name: string, area: string): Promise<'requested' | 'linked' | 'later' | 'needs-link' | 'failed'> {
  if (!client) return 'failed';
  try {
    const r = await client.rpc('request_academy_link', { p_name: name, p_area: area });
    if (r.error) return String((r.error as { code?: string }).code) === 'P0409' ? 'later' : (r.error as { code?: string }).code === '42501' ? 'needs-link' : 'failed';
    return r.data === 'linked' ? 'linked' : 'requested';
  } catch { return 'failed'; }
}

/** The card line: "Invited to {Academy} · {area}" (no dot when the area is unknown). */
export function inviteCardTitle(p: { academyName: string; area: string | null }, t: Words = shipped): string { return p.area ? t('b_academy.invited-to-in-area', { academy: p.academyName, area: p.area }) : t('b_academy.invited-to', { academy: p.academyName }); }
