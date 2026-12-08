// V6 (BR-06): the My Week rental warning source owned by lane L6 (BR-07 clash/travel: src/classes/weekClash.ts). The shell's registry (P31) calls `providerWeekWarnings`; this file never edits shell files.
// Lines carry batch names, venues and times only: no child, fee or family text.
import { rentalWarning } from './venueWarnings';
type Sel = { from: (t: string) => { select: (cols: string) => { eq: (col: string, v: string) => PromiseLike<{ data: unknown; error: { message?: string } | null }> } } };
export type WarningLine = { kind: 'rental'; level: 'soon' | 'ended'; batch: string; text: string };
export function rentalWarningLines(rows: { batch: string; rent_ends_on: string | null }[], today: string): WarningLine[] {
  return rows.map(r => ({ r, w: rentalWarning(r.rent_ends_on, today) })).filter(x => x.w.level !== 'none').sort((a, b) => (a.w.daysLeft ?? 0) - (b.w.daysLeft ?? 0) || a.r.batch.localeCompare(b.r.batch))
    .map(({ r, w }) => ({ kind: 'rental' as const, level: w.level as 'soon' | 'ended', batch: r.batch, text: `${r.batch}: ${w.text}` }));
}
export async function providerWeekWarnings(client: Sel | null | undefined, i: { academy: string; today: string; batches: Record<string, string>; /** Ignored (G6 F4): clash and travel sit on each My Week item via src/classes/weekClash.ts. */ events?: readonly unknown[] }): Promise<{ ok: true; lines: WarningLine[] } | { ok: false; reason: string }> {
  if (!client) return { ok: false, reason: 'Warnings could not be loaded.' };
  try {
    const q = await client.from('batch_venue_notes').select('batch_id,rent_ends_on').eq('academy_id', i.academy); if (q.error || !Array.isArray(q.data)) return { ok: false, reason: 'Warnings could not be loaded.' };
    const rows = (q.data as { batch_id?: unknown; rent_ends_on?: unknown }[]).filter(r => typeof r.batch_id === 'string').map(r => ({ batch: i.batches[r.batch_id as string] ?? 'A class', rent_ends_on: typeof r.rent_ends_on === 'string' ? r.rent_ends_on : null }));
    return { ok: true, lines: rentalWarningLines(rows, i.today) };
  } catch { return { ok: false, reason: 'Warnings could not be loaded.' }; }
}
