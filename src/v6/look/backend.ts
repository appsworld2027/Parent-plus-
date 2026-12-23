// The only database code for the look: coach_look (ids only, owner-only, candidate 202612231000) and the two facts
// from coach_profile that drive it (gender and the subjects in the coach's order).
import type { Choice, LookBackend, Row } from './service';

const COLUMNS: Record<Choice, [column: string, kind: string]> = {
  theme: ['theme_id', 'theme'], palette: ['palette_id', 'palette'], avatar: ['avatar_id', 'avatar'],
  tone: ['tone_id', 'tone'], font: ['font_id', 'font'], textSize: ['size_id', 'size'],
};
const CHOICES = Object.keys(COLUMNS) as Choice[];
type Res = { data?: unknown; error: { code?: string; message?: string } | null };
type Table = { select(c: string): { eq(c: string, v: string): { maybeSingle(): PromiseLike<Res> } }; upsert(row: Record<string, unknown>, o: { onConflict: string }): PromiseLike<Res> };

export function lookBackend(client: { from(table: string): unknown }, userId: string): LookBackend {
  const table = (name: string) => client.from(name) as Table;
  const read = async (name: string, columns: string) => {
    const r = await table(name).select(columns).eq('user_id', userId).maybeSingle();
    if (r.error) throw new Error(r.error.message ?? 'Could not load your look.');
    return (r.data ?? null) as Record<string, any> | null;
  };
  return {
    async load() {
      const [look, profile] = await Promise.all([read('coach_look', CHOICES.map(c => COLUMNS[c][0]).join(',')), read('coach_profile', 'gender,expertise')]);
      const row = look && Object.fromEntries(CHOICES.map(c => [c, look[COLUMNS[c][0]]?.split(':')[1] ?? null])) as Row;
      return { row, gender: profile?.gender ?? null, expertise: profile?.expertise ?? [] };
    },
    async save(patch) {
      const row: Record<string, unknown> = { user_id: userId };
      for (const [c, v] of Object.entries(patch) as [Choice, string | null][]) row[COLUMNS[c][0]] = v === null ? null : `${COLUMNS[c][1]}:${v}`;
      try {
        const { error } = await table('coach_look').upsert(row, { onConflict: 'user_id' });
        return !error ? 'saved' : /^23/.test(error.code ?? '') ? 'refused' : 'offline';
      } catch { return 'offline'; }
    },
  };
}
