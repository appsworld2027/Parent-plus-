// FB16 S4b (D1, D6, A5 #6, B1): academy links and coach invites, with or without a class. Pure rules and RPC wrappers; the database
// (candidate 202612161020) enforces every limit again. The invite link carries only a random token, never the proposed profile.
// The proposed profile is the academy owner's private proposal until the coach confirms it (CP-B1); never share or message it before.
import { shipped, type Words } from '../library';
export const COACH_INVITE_PARAM = 'coach_invite';
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type InviteRow = { id: string; createdAt: string; expiresAt: string; email: string; name: string; className: string | null; status: 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired' };
const INVITE_STATUSES: readonly string[] = ['pending', 'accepted', 'declined', 'revoked', 'expired'];
export type InviteProfile = { name: string; gender?: 'M' | 'F'; expertise?: string[]; phone?: string };
type Fail = { ok: false; reason: string; why?: 'limit' | 'other' };
const fail = (reason: string): Fail => ({ ok: false, reason });
const NOT_NOW = shipped('shell.not-available-nothing-changed');
const BAD_INVITE = shipped('b_academy.invite-not-available');
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.length > 0;

export function parseCoachInviteToken(search: string): string | null {
  try { const v = new URLSearchParams(search).get(COACH_INVITE_PARAM); return v && /^[0-9a-f]{64}$/.test(v) ? v : null; } catch { return null; }
}
export const buildCoachInviteLink = (origin: string, token: string): string => `${origin.replace(/\/+$/, '')}/?${COACH_INVITE_PARAM}=${token}`;

/** Mirrors coach_private.fb16_profile_ok. Returns a message, or null when fine. */
export function checkInviteProfile(p: Record<string, unknown> | null): string | null {
  if (p === null) return null;
  if (Object.keys(p).some(k => !['name', 'gender', 'expertise', 'phone'].includes(k))) return 'Only name, gender, expertise and phone can be proposed.';
  if (typeof p.name !== 'string' || p.name.trim().length < 1 || p.name.length > 100) return 'Enter the coach’s name (up to 100 characters).';
  if (p.gender !== undefined && p.gender !== 'M' && p.gender !== 'F') return 'Gender is M or F.';
  if (p.phone !== undefined && (typeof p.phone !== 'string' || p.phone.length > 30)) return 'Phone is too long.';
  if (p.expertise !== undefined && (!Array.isArray(p.expertise) || p.expertise.length > 10 || p.expertise.some(e => typeof e !== 'string' || e.length < 1 || e.length > 60))) return 'Choose up to 10 areas of expertise.';
  return null;
}
const parseProfile = (x: unknown): InviteProfile | null => (isObj(x) && checkInviteProfile(x) === null ? (x as InviteProfile) : null);

export const inviteService = {
  async create(c: RpcLike | null | undefined, i: { academy: string; classId: string | null; profile: Record<string, unknown> | null; email: string }, t: Words = shipped): Promise<{ ok: true; id: string; token: string; expiresAt: string } | Fail> {
    const bad = checkInviteProfile(i.profile); if (bad) return fail(bad); if (!c) return fail(t('shell.not-available-nothing-changed'));
    try {
      const r = await c.rpc('create_coach_invite', { target_academy: i.academy, batch_id_in: i.classId, profile_in: i.profile, email_in: i.email.trim() || null });
      const d = r.data;
      if (r.error || !isObj(d) || !text(d.id) || !text(d.token) || !text(d.expires_at)) {
        // Only the database's own "Too many open invites" is the limit; anything else must not be blamed on it (Q280 R2-4).
        return String((r.error as { message?: string } | null)?.message).includes('Too many open invites')
          ? { ...fail(t('staff.invite-too-many')), why: 'limit' }
          : { ...fail(t('staff.invite-not-created')), why: 'other' };
      }
      return { ok: true, id: d.id, token: d.token, expiresAt: d.expires_at };
    } catch { return fail(t('shell.not-available-nothing-changed')); }
  },
  async preview(c: RpcLike | null | undefined, token: string): Promise<{ ok: true; academyName: string; className: string | null; profile: InviteProfile | null } | Fail> {
    if (!c || !/^[0-9a-f]{64}$/.test(token)) return fail(BAD_INVITE);
    try {
      const r = await c.rpc('preview_coach_invite', { invite_token: token }); const d = r.data;
      if (r.error || !isObj(d) || !text(d.academy_name)) return fail(BAD_INVITE);
      return { ok: true, academyName: d.academy_name, className: text(d.class_name) ? d.class_name : null, profile: parseProfile(d.profile) };
    } catch { return fail(BAD_INVITE); }
  },
  async accept(c: RpcLike | null | undefined, token: string): Promise<{ ok: true; academyId: string; academyName: string; profile: InviteProfile | null } | Fail> {
    if (!c || !/^[0-9a-f]{64}$/.test(token)) return fail(BAD_INVITE);
    try {
      const r = await c.rpc('accept_coach_invite', { invite_token: token }); const d = r.data;
      if (r.error || !isObj(d) || !text(d.academy_id) || !text(d.academy_name)) return fail(BAD_INVITE);
      return { ok: true, academyId: d.academy_id, academyName: d.academy_name, profile: parseProfile(d.profile) };
    } catch { return fail(BAD_INVITE); }
  },
  async decline(c: RpcLike | null | undefined, token: string): Promise<{ ok: true } | Fail> {
    if (!c) return fail(NOT_NOW);
    try { const r = await c.rpc('decline_coach_invite', { invite_token: token }); return r.error ? fail(BAD_INVITE) : { ok: true }; } catch { return fail(NOT_NOW); }
  },
  async list(c: RpcLike | null | undefined, academy: string): Promise<{ ok: true; rows: InviteRow[] } | { ok: false }> {
    if (!c) return { ok: false };
    try {
      const r = await c.rpc('list_coach_invites', { target_academy: academy }); if (r.error || !Array.isArray(r.data)) return { ok: false };
      const rows: InviteRow[] = [];
      for (const x of r.data) if (isObj(x) && text(x.id) && text(x.created_at) && text(x.expires_at) && INVITE_STATUSES.includes(String(x.status))) {
        rows.push({ id: x.id, createdAt: x.created_at, expiresAt: x.expires_at, email: text(x.email) ? x.email : '', name: isObj(x.profile) && text(x.profile.name) ? x.profile.name : '', className: text(x.class_name) ? x.class_name : null, status: x.status as InviteRow['status'] });
      }
      return { ok: true, rows };
    } catch { return { ok: false }; }
  },
  async revoke(c: RpcLike | null | undefined, invite: string, t: Words = shipped): Promise<{ ok: true } | Fail> {
    if (!c) return fail(t('shell.not-available-nothing-changed'));
    try { const r = await c.rpc('revoke_coach_invite', { target_invite: invite }); return r.error ? fail(t('staff.invite-not-cancelled')) : { ok: true }; } catch { return fail(t('shell.not-available-nothing-changed')); }
  },
  async myLinks(c: RpcLike | null | undefined): Promise<{ id: string; academyName: string; status: 'active' | 'ended'; showOnPage: boolean }[]> {
    if (!c) return [];
    try {
      const r = await c.rpc('my_academy_links'); if (r.error || !Array.isArray(r.data)) return [];
      const out: { id: string; academyName: string; status: 'active' | 'ended'; showOnPage: boolean }[] = [];
      for (const x of r.data) if (isObj(x) && text(x.id) && text(x.academy_name) && (x.status === 'active' || x.status === 'ended')) out.push({ id: x.id, academyName: x.academy_name, status: x.status, showOnPage: x.show_academy_on_page === true });
      return out;
    } catch { return []; }
  },
};
