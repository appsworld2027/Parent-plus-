// A request that failed without a word from the server: it may have been carried out. Neither "saved" nor "not saved" may be said then (QA-DEF-14603, 14604).
// "abort": the app gives up on a request after 15 seconds (boundedFetch).
const LOST = /failed to fetch|network ?request failed|network ?error|load failed|fetch failed|timed? ?out|time-?out|abort|upstream|bad gateway|<html/i;
/** It went through, but what became of it could not be read afterwards, whatever the reason (QA-DEF-14964). */
export class NotRead extends Error {}
export function noAnswer(e: unknown): boolean {
  if (e instanceof NotRead) return true;
  const it = e as { code?: unknown; message?: unknown } | null;
  return !(typeof it?.code === 'string' && it.code) && LOST.test(String(it?.message ?? e ?? ''));
}
