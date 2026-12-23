// Who teaches in the academy (candidate 202612232130): names, roles and main subjects only. Answers are read by shape and never trusted.
export type MemberRole = 'owner' | 'admin' | 'coach' | 'assistant';
export type Member = { name: string; role: MemberRole; subject: string };
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const ROLES: readonly unknown[] = ['owner', 'admin', 'coach', 'assistant'];
const line = (x: unknown) => typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 100) : '';
/** null: could not be read. */
export async function academyMembers(c: RpcLike | null | undefined, academy: string): Promise<Member[] | null> {
  if (!c) return null;
  try {
    const r = await c.rpc('v6_academy_members', { p_academy: academy });
    if (r.error || !Array.isArray(r.data)) return null;
    return r.data.filter(x => !!x && ROLES.includes(x.role)).map(x => ({ name: line(x.name), role: x.role as MemberRole, subject: line(x.subject) }));
  } catch { return null; }
}
