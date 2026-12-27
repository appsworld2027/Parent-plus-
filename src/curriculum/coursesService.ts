// Connects the course engine to the course library in the database (public.library_course_release: published copies only, signed-in coaches only). Call once when the app starts.
import { connectPublished } from './loader';
import { createPublished, type PublishedReader, type PublishedStore } from './published';

type Answer = PromiseLike<{ data: unknown; error: unknown }>;
type Query = { eq(column: string, value: unknown): Query; order(column: string, how: { ascending: boolean }): Query; limit(n: number): Query; maybeSingle(): Answer };
export type CoursesClient = { from(table: string): { select(columns: string): Query } };

export function courseReader(client: CoursesClient): PublishedReader {
  const from = (columns: string, id: string) => client.from('library_course_release').select(columns).eq('course_id', id);
  return {
    newestVersion: async id => { const r = await from('version', id).order('version', { ascending: false }).limit(1).maybeSingle(); if (r.error) throw r.error; return (r.data as { version: number } | null)?.version ?? null; },
    read: async (id, version) => { const r = await from('content', id).eq('version', version).maybeSingle(); if (r.error) throw r.error; return (r.data as { content: unknown } | null)?.content ?? null; },
  };
}
/** Courses hold nothing private, so a browser keeps them beyond the visit; `fallback` is the phone's own store. */
export function courseStore(fallback: { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> }): PublishedStore {
  const web = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
  return { get: async key => { const w = web(); return w ? w.getItem(key) : fallback.getItem(key); }, set: async (key, value) => { const w = web(); if (w) w.setItem(key, value); else await fallback.setItem(key, value); } };
}
export function connectCourses(client: CoursesClient, fallback: Parameters<typeof courseStore>[0]): void {
  connectPublished(createPublished(courseReader(client), courseStore(fallback)));
}
