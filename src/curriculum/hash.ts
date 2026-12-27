// Stable 32-bit FNV-1a hash for deterministic daily rotation (ARCHITECTURE.md section 2: never randomness).
export function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
/** The one of `list` whose turn it is that day: each in turn, from a place of the coach's own, so never the same one two days running (QA-DEF-13615). */
export const turnOf = <T>(list: readonly T[], coachId: string, date: string): T => list[(fnv1a(coachId) + (Math.floor(Date.parse(date) / 86_400_000) || 0)) % list.length];
