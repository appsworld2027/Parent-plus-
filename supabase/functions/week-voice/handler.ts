// week-voice: a coach says when they teach; this returns the words and nothing else (V6-SCR-05, Voice).
// A new coach has no class yet, so voice-draft (which files a note under a class) cannot be used. Nothing is stored or logged here.
import type { Transcriber } from '../voice-draft/transcriber.ts';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_AUDIO = 5 * 1024 * 1024;
export interface WeekVoiceDeps {
  transcriber: Transcriber | null;
  verifyUser(token: string): Promise<{ id: string } | null>;
  ownsAcademy(academy: string, user: string, token: string): Promise<boolean>;
  reserveQuota(academy: string, user: string): Promise<Quota>;
}
export type Quota = 'ok' | 'limit' | 'limit_month';
/** What reserve_week_voice said. Any other failure (not applied, not reachable) throws: the recording is then not transcribed. */
export function quotaAnswer(ok: boolean, code: string): Quota {
  if (ok) return 'ok';
  if (code === 'P0409') return 'limit';
  if (code === 'P0002') return 'limit_month';
  throw new Error('quota');
}
export function createWeekVoiceHandler(deps: WeekVoiceDeps) {
  return async (request: Request): Promise<Response> => {
    const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,content-type,x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } });
    if (request.method === 'OPTIONS') return reply(200, {});
    if (request.method !== 'POST') return reply(405, { code: 'METHOD' });
    try {
      const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1];
      const user = token ? await deps.verifyUser(token) : null;
      if (!token || !user || !uuid.test(user.id)) return reply(401, { code: 'UNAUTHORIZED' });
      if (!deps.transcriber) return reply(503, { code: 'SETUP' });
      if (Number(request.headers.get('Content-Length') ?? 0) > MAX_AUDIO + 65536) return reply(413, { code: 'INVALID_AUDIO' });
      const form = await request.formData().catch(() => null) as { get(name: string): unknown } | null;
      const academy = form?.get('academy'), audio = form?.get('audio');
      if (typeof academy !== 'string' || !uuid.test(academy) || !(audio instanceof Blob) || !audio.size || !audio.type.startsWith('audio/')) return reply(400, { code: 'INVALID_AUDIO' });
      if (audio.size > MAX_AUDIO) return reply(413, { code: 'INVALID_AUDIO' });
      if (!await deps.ownsAcademy(academy, user.id, token)) return reply(403, { code: 'UNAUTHORIZED' });
      const quota = await deps.reserveQuota(academy, user.id);
      if (quota !== 'ok') return reply(429, { code: quota === 'limit_month' ? 'LIMIT_MONTH' : 'LIMIT' });
      let text = '';
      try { text = (await deps.transcriber.transcribe(new Uint8Array(await audio.arrayBuffer()), audio.type, AbortSignal.timeout(40000))).text.trim(); }
      catch { return reply(502, { code: 'PROVIDER' }); }
      return text ? reply(200, { transcript: text }) : reply(422, { code: 'NO_SPEECH' });
    } catch { return reply(502, { code: 'UNAVAILABLE' }); }
  };
}
