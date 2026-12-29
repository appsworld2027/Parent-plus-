// Does the first screen stand? What nobody waits for is fetched only then: on a slow line it would take the line from the facts Home waits for (PR #965). The parts themselves are parts.ts.
/** After this long the rest is fetched all the same: a coach may be about to lose the connection, or meet a way in without Home. */
export const STANDS_LIMIT_MS = 8000;
let stands = false; const waiting = new Set<() => void>();
/** Home shows its classes, or says that it could not; or another screen opened first. */
export function homeStands(): void { stands = true; [...waiting].forEach(go => go()); }
/** Calls `go` once: when the first screen stands, or after the limit. Gives back what calls it off. */
export function onceHomeStands(go: () => void, limit = STANDS_LIMIT_MS): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined; const stop = () => { clearTimeout(timer); waiting.delete(now); }, now = () => { stop(); go(); };
  if (stands) go(); else { waiting.add(now); timer = setTimeout(now, limit); }
  return stop;
}
