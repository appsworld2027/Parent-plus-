// "See what was sent": the readable form is made from the text that was sent, and from nothing else (VL-E-05, VL-E-06).
import { expect, it } from 'vitest';
import type { Inputs } from '../../supabase/functions/_shared/voice-lab/contract';
import { think, type Env } from '../../supabase/functions/_shared/review/services';
import { ORIGINAL, question } from '../../supabase/functions/voice-lab/prompt';
import { readAnswer, readBody } from '../../admin/voice-lab/feedback/sent';

const inputs: Inputs = { subject: 'Gymnastics', className: 'Little Stars', ages: '5 to 7', names: ['Mira'], skills: ['Balance'], language: 'en' };
const ENV: Env = { CLOUDFLARE_ACCOUNT_ID: 'acc0000000000000000000000000000f', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' };
/** The very text our server hands to a service. */
async function bodyOf(service: 'groq' | 'cloudflare'): Promise<string> { let body = ''; await think(ENV, [service], question({ engine: 'x', words: 'Mira was brave.\nShe jumped.', inputs, instruction: null }).question!, [], new AbortController().signal, 1000, (async (_u: string, i: RequestInit) => { body = String(i.body); return new Response('{}'); }) as unknown as typeof fetch).catch(() => undefined); return body; }

it.each(['groq', 'cloudflare'] as const)('%s: instruction, inputs, transcript, answer form, model and settings', async service => {
  const body = await bodyOf(service), r = readBody(body)!; expect(r.instruction).toBe(ORIGINAL); expect(r.words).toBe('Child A was brave.\nShe jumped.'); expect(r.inputs).toEqual({ subject: 'Gymnastics', class: 'Little Stars', ages: '5 to 7', skills: ['Balance'], language: 'English' }); expect(r.model).toBe(JSON.parse(body).model);
  expect(r.form).toEqual(JSON.parse(body).response_format); expect(r.settings).toMatchObject({ temperature: 0, max_completion_tokens: 2400 }); expect(JSON.stringify(r)).not.toContain('Mira');
});
it('nothing of the text is left out: what we do not know stands under the settings', async () => {
  const b = JSON.parse(await bodyOf('groq')); b.secret_extra = { a: 1 }; b.messages.push({ role: 'user', content: 'One more' }); b.messages[0].cache = 'yes'; const r = readBody(JSON.stringify(b))!;
  expect(r.settings).toMatchObject({ secret_extra: { a: 1 } }); const all = JSON.stringify(r); for (const x of ['One more', 'cache']) expect(all).toContain(x);
});
it('a text that is not what we know is not made readable, never guessed', () => { for (const t of ['', 'no json', '[]', 'null', '3', '{"messages":"x"}', '{"messages":[]}']) expect(readBody(t), t).toBeNull(); const odd = readBody('{"model":"m","messages":[{"role":"system","content":"S"},{"role":"user","content":"plain"}]}')!; expect(odd).toMatchObject({ model: 'm', instruction: 'S', inputs: null, words: 'plain' }); });
it('the answer inside a raw answer', () => {
  const chat = (content: unknown) => JSON.stringify({ choices: [{ message: { content } }] }); expect(readAnswer(chat('{"coach":[]}'))).toBe('{\n  "coach": []\n}'); expect(readAnswer(chat({ coach: [] }))).toBe('{\n  "coach": []\n}'); expect(readAnswer(JSON.stringify({ result: { response: '{"a":1}' } }))).toBe('{\n  "a": 1\n}'); expect(readAnswer(JSON.stringify({ result: { choices: [{ message: { content: 'Hello' } }] } }))).toBe('Hello');
  for (const t of ['', 'oops', '{"error":"busy"}', 'null', '{"choices":[]}']) expect(readAnswer(t), t).toBeNull();
});
