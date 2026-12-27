// The newest published copy of a course or a coach type (06-CONTENT-LIBRARY.md section 9): what the phone kept → the database's newer copy, if it comes in time.
// The database reader and the phone's store are passed in, so this file knows neither (the same pattern as src/library/release.ts). Nothing here can empty a screen: every failure keeps the best
// valid copy so far, and what does not pass its checks is never used and never kept.
export type PublishedReader = { newestVersion(id: string): Promise<number | null>; read(id: string, version: number): Promise<unknown> };
export type PublishedStore = { get(key: string): Promise<string | null>; set(key: string, value: string): Promise<void> };
export type Published = { newest<T extends { version: number }>(id: string, shipped: T | null, parse: (content: unknown) => T | null): Promise<T | null> };

export const publishedKey = (id: string) => `parentplus.course.v1.${id.replace(':', '.')}`;
const newer = <T extends { version: number }>(a: T | null, b: T | null): T | null => (a && b ? (b.version > a.version ? b : a) : a ?? b);

/** `waitMs`: how long the first look at a course may wait for the network. An answer that comes later is kept for the next opening, so one visit never mixes two versions of a course. */
export function createPublished(reader: PublishedReader, store: PublishedStore, { waitMs = 1500 } = {}): Published {
  const seen = new Map<string, Promise<unknown>>();
  async function saved<T extends { version: number }>(id: string, parse: (c: unknown) => T | null): Promise<T | null> {
    try { return parse(JSON.parse((await store.get(publishedKey(id))) ?? 'null')); } catch { return null; }
  }
  async function fetchNewer<T extends { version: number }>(id: string, have: number, parse: (c: unknown) => T | null): Promise<T | null> {
    try {
      const version = await reader.newestVersion(id); if (!version || version <= have) return null;
      const content = await reader.read(id, version), next = parse(content); if (!next || next.version !== version) return null;
      try { await store.set(publishedKey(id), JSON.stringify(content)); } catch { /* full or blocked storage: still use it now */ }
      return next;
    } catch { return null; }
  }
  async function open<T extends { version: number }>(id: string, shipped: T | null, parse: (c: unknown) => T | null): Promise<T | null> {
    const best = newer(shipped, await saved(id, parse));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<null>(done => { timer = setTimeout(() => done(null), waitMs); });
    const next = await Promise.race([fetchNewer(id, best?.version ?? 0, parse), late]); clearTimeout(timer);
    return newer(best, next);
  }
  return {
    newest<T extends { version: number }>(id: string, shipped: T | null, parse: (c: unknown) => T | null) {
      const known = seen.get(id); if (known) return known as Promise<T | null>;
      const p = open(id, shipped, parse); seen.set(id, p);
      void p.then(r => { if (!r) seen.delete(id); }); // nothing yet: ask again next time
      return p;
    },
  };
}
