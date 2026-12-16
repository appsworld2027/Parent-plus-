// FB16 S4a (D1, CP-A7): every user owns a space (their academies row); an academy links to coaches (S4b). This reader lists the spaces
// the caller can open (candidate 202612161010 my_spaces). Own space first. Not wired into the shell yet: the space switcher arrives with S4b.
export const SPACE_LABEL = 'Teaching business profile';
export type SpaceRole = 'owner' | 'admin' | 'coach';
export type Space = { id: string; name: string; timezone: string; currency: string; role: SpaceRole; isOwn: boolean };
type Rpc = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
/** Malformed rows and unknown roles are dropped, never trusted. */
export function parseSpaces(data: unknown): Space[] {
  if (!Array.isArray(data)) return [];
  const out: Space[] = [];
  for (const r of data) {
    if (!r || typeof r !== 'object') continue;
    const { id, name, timezone, currency, role, is_own } = r as Record<string, unknown>;
    if (!text(id) || !text(name) || !text(timezone) || !text(currency) || (role !== 'owner' && role !== 'admin' && role !== 'coach') || typeof is_own !== 'boolean') continue;
    out.push({ id, name, timezone, currency, role, isOwn: is_own });
  }
  return out;
}
export async function loadMySpaces(c: Rpc): Promise<Space[]> {
  const r = await c.rpc('my_spaces');
  if (r.error) throw new Error('Spaces lookup failed');
  return parseSpaces(r.data);
}
/** The remembered space if still listed, else the own space, else the first. */
export function pickActiveSpace(spaces: readonly Space[], preferredId: string | null | undefined): Space | null {
  return spaces.find(s => s.id === preferredId) ?? spaces.find(s => s.isOwn) ?? spaces[0] ?? null;
}
