// What voice-lab needs from outside: who asks, may they, our database, the settings. The real ones, on Supabase; the tests bring their own.
import type { Feedback, FeedbackRequest, LabError, OptionsAnswer, Result, Sent } from '../_shared/voice-lab/contract.ts';
import type { Env } from '../_shared/review/services.ts';
import type { CloudEar } from './hear/list.ts';

export type DbName = 'voice_lab_use' | 'voice_lab_state' | 'voice_lab_prompt_list' | 'voice_lab_prompt_save' | 'voice_lab_prompt_delete' | 'voice_lab_choice_read' | 'voice_lab_choice_save';
export type DbAnswer = { ok: boolean; /** Of the refusal; its text is not read. */ code: string; hint: string; body: unknown };
/** AI feedback (feedback/*.ts and prompt.ts). `run` may throw: the handler then says why from what became of the call. */
export type FeedbackSeam = {
  /** The lab's own instruction. */ original: string; options(env: Env): OptionsAnswer['options'];
  /** The listed names in a prompt; empty: it may go. */ mayUsePrompt(instruction: string, names: string[]): string[];
  run(request: FeedbackRequest, d: { env: Env; ask: typeof fetch; sent: Sent[]; signal: AbortSignal; /** Why a call failed, as the page is told. */ code(e: unknown): LabError; /** The door has looked at this prompt with `mayUsePrompt`. Without it `run` looks itself. */ promptChecked?: boolean }): Promise<Result<Feedback>>;
};
export interface Deps {
  env: Env; /** To the services; only counted.ts calls it. */ fetch: typeof fetch; feedback: FeedbackSeam; /** Only for a test of a new engine. */ ears?: readonly CloudEar[];
  verifyUser(token: string, signal: AbortSignal): Promise<{ id: string } | null>;
  /** The one rule of the Admin pages, asked with the caller's own sign-in. */ admin(token: string, signal: AbortSignal): Promise<boolean>;
  db(name: DbName, args: Record<string, unknown>, signal: AbortSignal): Promise<DbAnswer>;
}
/** Only these settings are read, without a space or a line end around them: a header drops those, so a service would repeat the key without them. */
const SETTINGS = ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ZDR_CONFIRMED', 'GROQ_API_KEY', 'GROQ_ZDR_CONFIRMED', 'SARVAM_API_KEY', 'SARVAM_ZDR_CONFIRMED'];
export function realDeps(setting: (name: string) => string | undefined, ask: typeof fetch): Omit<Deps, 'feedback'> {
  const url = setting('SUPABASE_URL') ?? '', pub = setting('SUPABASE_ANON_KEY') ?? '', own = setting('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const rpc = async (name: string, args: object, key: string, bearer: string, signal: AbortSignal): Promise<DbAnswer> => {
    const r = await ask(`${url}/rest/v1/rpc/${name}`, { method: 'POST', signal, headers: { apikey: key, Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }), body = await r.json().catch(() => undefined);
    return r.ok ? { ok: true, code: '', hint: '', body } : { ok: false, code: String(body?.code ?? ''), hint: String(body?.hint ?? ''), body: null };
  };
  return { env: Object.fromEntries(SETTINGS.map(n => [n, setting(n)?.trim()])), fetch: ask,
    async verifyUser(token, signal) {
      const r = await ask(`${url}/auth/v1/user`, { headers: { apikey: pub, Authorization: `Bearer ${token}` }, signal }); if (r.ok) return await r.json();
      await r.body?.cancel().catch(() => undefined); if (r.status >= 500 || r.status === 429) throw new Error('auth'); return null;
    },
    async admin(token, signal) { const r = await rpc('library_admin_check', {}, pub, token, signal); if (!r.ok || typeof r.body !== 'boolean') throw new Error('admin'); return r.body; },
    db: (name, args, signal) => rpc(name, args, own, own, signal) };
}
