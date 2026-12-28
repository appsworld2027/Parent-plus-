// Called by pg_cron with x-retention-secret (202612281060), never by a person. Deploy with verify_jwt = false, after 202612281050 and before 202612281060.
import { createAuthorised } from '../voice-retention/authorise.ts';
import { createPictureCleanup, deletePicture } from './handler.ts';
declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (r: Request) => Promise<Response>): void };
const url = Deno.env.get('SUPABASE_URL') ?? '', key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const rpc = async (name: string, args: object) => { const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(15_000) }); if (!r.ok) throw new Error(name); return r; };
Deno.serve(createPictureCleanup({
  authorised: createAuthorised({ url, serviceKey: key, fetchFn: fetch }),
  async pending(max) { return ((await (await rpc('moment_pictures_to_delete', { p_max: max })).json()) as unknown[]).filter((p): p is string => typeof p === 'string'); },
  remove: deletePicture(url, key, fetch),
  async clear(path) { await rpc('moment_picture_deleted', { p_path: path }); },
}));
