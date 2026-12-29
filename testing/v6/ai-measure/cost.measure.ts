// What the comparison costs a coach, on real answers of both listeners (real-answers.json, P395): lines handed over, lines without a tick, lines with a mark. Run: npx vitest run --config testing/v6/ai-measure/vitest.path.mts cost
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { doubted } from '../../../src/v6/review/prepare';
import { sortWords } from '../../../src/v6/review/sort';
import { twoEars } from '../../../supabase/functions/review-words/ears';
const ZDR = { CLOUDFLARE_ACCOUNT_ID: 'abcdef0123456789', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' }, kids = ['Rehan Shah', 'Aarav Patil', 'Mira Sen', 'Kiran Rao', 'Karan Joshi'].map(name => ({ id: name, name }));
test('cost', async () => {
  const all = JSON.parse(readFileSync('testing/v6/ai-measure/real-answers.json', 'utf8')) as { said: string; noise_dB_below_voice: number; turbo: string; large: string }[], out: string[] = [];
  for (const db of [10, 2]) { let lost = 0, lines = 0, open = 0, asked = 0, marked = 0, notes = 0;
    for (const n of all.filter(x => x.noise_dB_below_voice === db)) { notes++; const parts = await twoEars(ZDR, ['cloudflare', 'groq'], new Uint8Array(3), 'webm', new AbortController().signal, 3000, async () => true, (async (u: unknown) => { const segments = [{ start: 0, text: String(u).includes('cloudflare') ? n.turbo : n.large }]; return new Response(JSON.stringify({ result: { segments }, segments })); }) as never);
      if (!parts.length) { lost++; continue; } const text = parts.map(p => p.text).join(' '), l = doubted(sortWords(text, { children: kids, everyone: [], activities: [], skills: [], way: 'said' } as never), parts, kids, text);
      lines += l.length; asked += l.filter(x => x.ask.length || x.unknown).length; open += l.filter(x => !x.on && !x.ask.length && !x.unknown).length; marked += l.filter(x => x.on && (x.unsure?.length || (x as { other?: string }).other)).length; }
    out.push(`noise ${db} dB below: ${notes} notes, lost ${lost}, lines ${lines}, waiting for a tick ${open}, asked "who" ${asked}, ticked with a mark ${marked}`); }
  writeFileSync(process.env.OUT ?? '/dev/stdout', out.join('\n') + '\n');
});
