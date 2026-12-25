// Requests for the invited coach (candidate 202612231600). The database decides; answers are read by shape and never trusted.
import type { AssignedClass, SavedStep } from './flow';

export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type InviteState =
  | { status: 'valid' | 'joined'; academy: string; owner: string; subject: string; step: SavedStep | null; suggestedName: string }
  | { status: 'expired' | 'used' | 'revoked' | 'wrong' | 'offline' };

const TOKEN = /^[0-9a-f]{64}$/;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const line = (x: unknown): string => typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 100) : '';
const step = (x: unknown): SavedStep | null => x === 'verify' || x === 'role' || x === 'profile' || x === 'classes' || x === 'done' ? x : null;
const num = (x: unknown): number | null => typeof x === 'number' && Number.isFinite(x) ? x : null;

/** The answer of one call, or null for any failure. */
async function ask(c: RpcLike | null | undefined, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (!c) return null;
  try { const r = await c.rpc(name, args); return r.error ? null : r.data; } catch { return null; }
}

export const invitedService = {
  async state(c: RpcLike | null | undefined, token: string): Promise<InviteState> {
    if (!TOKEN.test(token)) return { status: 'wrong' };
    const d = await ask(c, 'v6_invite_state', { p_token: token });
    if (!isObj(d)) return { status: 'offline' };
    if (d.status === 'expired' || d.status === 'used' || d.status === 'revoked' || d.status === 'wrong') return { status: d.status };
    if ((d.status !== 'valid' && d.status !== 'joined') || !line(d.academy_name)) return { status: 'offline' };
    return { status: d.status, academy: line(d.academy_name), owner: line(d.owner_name), subject: line(d.subject) || 'drawing', step: step(d.step), suggestedName: line(d.suggested_name) };
  },
  /** The step to continue at, or null when nothing was joined. */
  async accept(c: RpcLike | null | undefined, token: string): Promise<SavedStep | null> {
    const d = await ask(c, 'v6_accept_invite', { p_token: token });
    return isObj(d) ? step(d.step) : null;
  },
  async saveStep(c: RpcLike | null | undefined, token: string, at: SavedStep): Promise<boolean> {
    return (await ask(c, 'v6_invited_step', { p_token: token, p_step: at })) !== null;
  },
  async classes(c: RpcLike | null | undefined, token: string): Promise<AssignedClass[] | null> {
    const d = await ask(c, 'v6_invited_classes', { p_token: token });
    if (!Array.isArray(d)) return null;
    return d.filter(isObj).filter(x => line(x.name)).map(x => ({ name: line(x.name), days: Array.isArray(x.days) ? x.days.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 7) : [], sessions: num(x.sessions) ?? 0, ageMin: num(x.age_min), ageMax: num(x.age_max) }));
  },
  async askRoleChange(c: RpcLike | null | undefined, token: string): Promise<boolean> {
    return (await ask(c, 'v6_ask_role_change', { p_token: token })) === true;
  },
  async roleRequests(c: RpcLike | null | undefined, academy: string): Promise<{ id: string; name: string }[]> {
    const d = await ask(c, 'v6_role_requests', { p_academy: academy });
    return Array.isArray(d) ? d.filter(isObj).filter(x => line(x.id) && line(x.name)).map(x => ({ id: line(x.id), name: line(x.name) })) : [];
  },
  async roleRequestSeen(c: RpcLike | null | undefined, id: string): Promise<boolean> {
    return (await ask(c, 'v6_role_request_seen', { p_request: id })) === true;
  },
};
