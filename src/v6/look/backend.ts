// The only database code for the look: coach_look (ids only, owner-only, candidate 202612231000) and the facts that drive it:
// gender and subjects from coach_profile, the coach's name from profiles.
import type { CoachLook } from '../../library';
import type { Choice, LookBackend } from './service';

const COLUMNS: Record<Choice, [column: string, kind: string]> = {
  theme: ['theme_id', 'theme'], palette: ['palette_id', 'palette'], avatar: ['avatar_id', 'avatar'],
  tone: ['tone_id', 'tone'], font: ['font_id', 'font'], textSize: ['size_id', 'size'],
};
const CHOICES = Object.keys(COLUMNS) as Choice[];
type Res = { data?: unknown; error: { code?: string; message?: string } | null };
type Table = { select(c: string): { limit(n: number): PromiseLike<Res>; eq(c: string, v: string): { maybeSingle(): PromiseLike<Res> } }; upsert(row: Record<string, unknown>, o: { onConflict: string }): PromiseLike<Res> };

export function lookBackend(client: { from(table: string): unknown }, userId: string): LookBackend {
  const table = (name: string) => client.from(name) as Table;
  const read = async (name: string, columns: string, key = 'user_id') => {
    const r = await table(name).select(columns).eq(key, userId).maybeSingle();
    if (r.error) throw new Error(r.error.message ?? 'Could not load your look.');
    return (r.data ?? null) as Record<string, any> | null;
  };
  // Only to read a specialisation from: without them the look is simply the subject's own.
  const classNames = async () => {
    try {
      const r = await table('batches').select('name,archived_at').limit(200);
      return ((r.data ?? []) as { name: string; archived_at: string | null }[]).filter(b => !b.archived_at).map(b => b.name);
    } catch { return []; }
  };
  return {
    async load() {
      const [look, profile, person, classes, call] = await Promise.all([read('coach_look', CHOICES.map(c => COLUMNS[c][0]).join(',')), read('coach_profile', 'gender,expertise,class_name'), read('profiles', 'display_name', 'id'), classNames(),
        read('coach_profile', 'call_name').catch(() => null)]); // read by itself: without it parents read "Coach" and the first name
      const row = look && Object.fromEntries(CHOICES.map(c => [c, look[COLUMNS[c][0]]?.split(':')[1] ?? null])) as CoachLook;
      return { row, gender: profile?.gender ?? null, expertise: profile?.expertise ?? [], name: person?.display_name ?? '', ...(call?.call_name && { called: call.call_name as string }), classes: [...classes, ...(profile?.class_name ? [profile.class_name as string] : [])] };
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
