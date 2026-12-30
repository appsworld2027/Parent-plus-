#!/usr/bin/env bash
# P469: the live app's three calls (think, hear, hearHindi) with services.ts of origin/main and of this branch: same requests byte for byte, same results. Nothing leaves.
set -euo pipefail
cd "$(dirname "$0")/../../.."; R=supabase/functions/_shared/review; T=$R/p469-old.ts; trap 'rm -f $T testing/voice-lab/p469/live.mts' EXIT
git show origin/main:$R/services.ts > $T
cat > testing/voice-lab/p469/live.mts <<'T'
import * as old from '../../../supabase/functions/_shared/review/p469-old.ts'; import * as now from '../../../supabase/functions/_shared/review/services.ts';
const env = { CLOUDFLARE_ACCOUNT_ID: 'acc00000000f', CLOUDFLARE_API_TOKEN: 'c', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'g', GROQ_ZDR_CONFIRMED: 'yes' }, s = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 200, 255]), q: any = { name: 'n', system: 'sys ä', user: 'u {"a":1}', schema: { type: 'object' }, tokens: 99, sample: null };
const seg = { segments: [{ start: 0.5, end: 2, text: ' آج ', no_speech_prob: 0.1, avg_logprob: -0.2, compression_ratio: 1.1, words: [{ word: 'x', start: 0, end: 1 }] }, { start: 2, text: 'b' }], words: [{ word: 'x', start: 0, end: 1 }] };
const answers: [string, () => Response][] = [['segments', () => Response.json(seg)], ['cf', () => Response.json({ result: seg, success: true })], ['text', () => Response.json({ text: 'hi', words: [] })], ['empty', () => Response.json({ text: ' ' })], ['none', () => Response.json({})], ['chat', () => Response.json({ choices: [{ finish_reason: 'stop', message: { content: '{"a":1}' } }] })], ['cut', () => Response.json({ choices: [{ finish_reason: 'length', message: { content: '{' } }] })], ['429', () => new Response('x', { status: 429 })], ['500', () => new Response('x', { status: 500 })]];
async function wire(init: any) { const b = init.body; let body: unknown = b; if (b instanceof FormData) { body = []; for (const [k, v] of b) (body as unknown[]).push([k, v instanceof File ? [v.name, v.type, [...new Uint8Array(await v.arrayBuffer())]] : v]); } return { m: init.method, h: init.headers, body, keys: Object.keys(init) }; }
async function run(m: any, f: (m: any, ask: any) => Promise<unknown>, a: () => Response) { const sent: unknown[] = []; const ask = async (u: string, i: any) => { sent.push([u, await wire(i)]); return a(); }; let out: unknown; try { out = await f(m, ask); } catch (e: any) { out = [e.constructor.name, e.kind ?? e.message]; } return JSON.stringify([sent, out]); }
let n = 0, bad = 0; const sig = new AbortController().signal, lists = [['cloudflare'], ['groq'], ['cloudflare', 'groq'], ['groq', 'cloudflare'], ['stand-in'], []];
const cases: ((l: string[]) => (m: any, ask: any) => Promise<unknown>)[] = [l => (m, a) => m.think(env, l, q, [], sig, 9000, a), l => (m, a) => m.think(env, l, q, [s], sig, 9000, a), ...[undefined, 'hi', 'gu'].flatMap(g => [false, true].map(o => (l: string[]) => (m: any, a: any) => m.hear(env, l, s, 'webm', g, sig, 9000, a, o))), l => (m, a) => m.hearHindi(env, l, s, 'mp4', sig, 9000, async () => true, a), l => (m, a) => m.hearHindi(env, l, s, 'wav', sig, 9000, async () => false, a)];
for (const l of lists) for (const c of cases) for (const [, a] of answers) { n++; if (await run(old, c(l), a) !== await run(now, c(l), a)) { bad++; console.log('DIFFERENT', l, String(c)); } }
console.log(`${n} combinations, ${bad} different`); process.exit(bad ? 1 : 0);
T
node --experimental-strip-types --no-warnings testing/voice-lab/p469/live.mts
