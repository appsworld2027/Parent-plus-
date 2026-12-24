// Who teaches which class, as the academy's staff list says (row rule: the owner reads all of it, a coach their own line). Nobody else in the academy: an empty answer.
type Line = { user_id: string; role: string; batch_ids: string[] | null; granted_at: string | null };
/** `theirs`: classes that an invited coach has. `joinedAt`: since when the reader is a coach here; null for the owner. */
export type Team = { theirs: string[]; joinedAt: string | null };
export async function loadTeam(client: { from: (table: string) => any } | null, academyId: string, userId: string): Promise<Team> {
  if (!client) throw new Error('Client unavailable');
  const r = await client.from('academy_staff').select('user_id,role,batch_ids,granted_at').eq('academy_id', academyId).is('revoked_at', null); if (r.error) throw r.error;
  const coaches = ((r.data ?? []) as Line[]).filter(x => x.role === 'coach');
  return { theirs: [...new Set(coaches.filter(x => x.user_id !== userId).flatMap(x => x.batch_ids ?? []))], joinedAt: coaches.find(x => x.user_id === userId)?.granted_at ?? null };
}
