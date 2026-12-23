// Brings the founders' newest published wording to the phone. The database reader and the phone's store are passed in, so this file knows neither.
// Order: last good wording on the phone at once → ask only for the newest number → download only if it is newer. Any failure keeps what we have.
import { parseRelease } from './copy';
import type { Release } from './types';

export type ReleaseReader = { newestVersion(): Promise<number | null>; read(version: number): Promise<unknown> };
export type ReleaseStore = { get(): Promise<string | null>; set(value: string): Promise<void> };

export async function savedRelease(store: ReleaseStore): Promise<Release | null> {
  try { return parseRelease(JSON.parse((await store.get()) ?? 'null')); } catch { return null; }
}
export async function refreshRelease(reader: ReleaseReader, store: ReleaseStore, current: Release | null): Promise<Release | null> {
  try {
    const newest = await reader.newestVersion();
    if (!newest || newest <= (current?.version ?? 0)) return current;
    const next = parseRelease(await reader.read(newest));
    if (!next) return current;
    try { await store.set(JSON.stringify(next)); } catch { /* full or blocked storage: still use it now */ }
    return next;
  } catch { return current; }
}
