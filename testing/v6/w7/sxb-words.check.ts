// Lane SXB, QA-DEF-13762: which everyday words are asked about now and were not before, with every name of all five lists and 14 names with a short e or o beside 300 everyday sentences. App only (the database agrees: sxb-everyday, sxb-old-new).
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
type App = { certain: boolean; ask: string[] }; type Mod = { namesIn: (t: string, k: string[]) => App };
test('words', async () => {
  const [a, b] = await Promise.all(['/tmp/w7/sxb/old', '/tmp/w7/w36'].map(d => import(/* @vite-ignore */ `${d}/src/shared/childNames.ts`) as Promise<Mod>));
  const L = JSON.parse(readFileSync('/tmp/w7/sxb/texts.json', 'utf8')) as { en: string; own: string }[], E = JSON.parse(readFileSync('/tmp/w7/rva/everyday.json', 'utf8')) as { say: Record<string, string[]> };
  const names = [...new Set(L.flatMap(x => [x.en, x.own])), ...'ऍड्रियन ॲन्सन ॲल्वारो ॲन्ड्र्यू ऑस्कर ऑस्टिन ऑलिव्हर ॲलेक्स ॲना ॲमी ॲनी ॲन ઍલેક્સ ઑસ્કર'.split(' ')], out: string[] = [];
  // Short words of every day that begin with a short e or o, or with ए and ओ.
  const more = 'ऑफिस ऑनलाइन ऑगस्ट ऑक्टोबर ऑर्डर ऑटो ऑडिओ ॲप ॲपवर ॲक्शन ॲनिमेशन ऍप ॲड एक एकदा ओळख ओके ओळी एका अ आ और ओर ऐसे ऐका ऑल एल एप એપ ઍપ ઑફિસ ઑનલાઇન ઓફિસ એક ઓળખ'.split(' ').map(w => `आज ${w} के लिए`);
  let n = 0; const count = [0, 0];
  for (const [l, said] of [...Object.entries(E.say), ['short', more] as const]) for (const t of said) for (const x of names) { n++; const p = a.namesIn(t, [x]), q = b.namesIn(t, [x]); if (p.ask.length) count[0]++; if (q.ask.length) count[1]++; if (JSON.stringify(p) !== JSON.stringify(q)) out.push(`${l} | ${t} | ${x} | ${JSON.stringify(p)} -> ${JSON.stringify(q)}`); }
  writeFileSync('/tmp/w7/sxb/words.txt', [`${n} pairs of an everyday sentence and one name (${names.length} names); asked before ${count[0]}, now ${count[1]}; different ${out.length}`, ...out].join('\n') + '\n'); expect(n).toBeGreaterThan(1000);
}, 900000);
