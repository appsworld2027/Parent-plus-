// A request that failed without a word from the server: it may have been carried out. Neither "saved" nor "not saved" may be said then (QA-DEF-14603, 14604).
const LOST = /failed to fetch|network ?request failed|network ?error|load failed|fetch failed|timed? ?out|time-?out|bad gateway|<html/i;
export function noAnswer(e: unknown): boolean {
  const it = e as { code?: unknown; message?: unknown } | null;
  return !(typeof it?.code === 'string' && it.code) && LOST.test(String(it?.message ?? e ?? ''));
}
