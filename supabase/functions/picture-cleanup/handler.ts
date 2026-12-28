// picture-cleanup: every ten minutes it deletes the files of shared pictures that were taken back, or whose agreement ended (10-V6.6-CHANGES 4.6, 6.4). No signed-in person may delete there, so a server job does it.
// A file leaves the list only when storage says it is gone; everything else is tried again in the next run. The answer holds numbers only: never a path. Same shape as voice-retention, which is not changed.
import { storageObjectGone } from '../voice-retention/handler.ts';
export interface CleanupDeps {
  authorised(request: Request): Promise<boolean>;
  /** moment_pictures_to_delete, oldest first. */ pending(max: number): Promise<string[]>;
  remove(path: string): Promise<boolean>;
  /** moment_picture_deleted. */ clear(path: string): Promise<void>;
}
export const BUCKET = 'parentplus-class-media', BATCH = 200;
/** A run ends before the server ends it, and side by side only a few files are asked for. */
const LONGEST_MS = 90_000, AT_ONCE = 5;
/** A path of ours: folders and a file name, nothing that climbs out of the bucket. */
const isPath = (p: string) => p.length > 0 && p.split('/').every(s => s !== '' && s !== '.' && s !== '..');
export const deletePicture = (base: string, key: string, ask: typeof fetch) => async (path: string): Promise<boolean> => {
  if (!isPath(path)) return false;
  // No Content-Type: with one and no body storage answers 400 and the file stays (QA-DEF-2702).
  const r = await ask(`${base}/storage/v1/object/${BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) });
  return storageObjectGone(r.status, r.ok ? '' : await r.text().catch(() => ''));
};
export function createPictureCleanup(deps: CleanupDeps) {
  return async (request: Request): Promise<Response> => {
    const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (request.method !== 'POST') return reply(405, { code: 'METHOD' });
    if (!await deps.authorised(request).catch(() => false)) return reply(401, { code: 'NOT_ALLOWED' });
    const end = Date.now() + LONGEST_MS; let paths: string[], deleted = 0; try { paths = await deps.pending(BATCH); } catch { return reply(500, { code: 'UNAVAILABLE' }); }
    const queue = [...paths], work = async () => { for (let p = queue.shift(); p !== undefined && Date.now() < end; p = queue.shift()) { try { if (await deps.remove(p)) { await deps.clear(p); deleted++; } } catch { /* stays on the list */ } } };
    await Promise.all(Array.from({ length: AT_ONCE }, work)); return reply(200, { deleted, failed: paths.length - deleted });
  };
}
