// Lane SXB, QA-DEF-13762: names that begin with a short e or o, with endings and other spellings: is anything asked by the old check silent now?
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
type App = { certain: boolean; ask: string[] }; type Mod = { namesIn: (t: string, k: string[]) => App };
test('short', async () => {
  const [a, b] = await Promise.all(['/tmp/w7/sxb/old', '/tmp/w7/w36'].map(d => import(/* @vite-ignore */ `${d}/src/shared/childNames.ts`) as Promise<Mod>));
  const N = 'ॲना ॲनी ॲन ॲमी ॲलन ॲलेक्स ॲलिस ॲड्रियन ॲन्सन ॲल्वारो ॲन्ड्र्यू ॲग्नेस ॲशली ॲबी ॲडम ऑस्कर ऑस्टिन ऑलिव्हर ऑड्री ऑलिव्हिया ऍनी ऍलिस ऑब्रे ઍલેક્સ ઍના ઑસ્કર ઑલિવર'.split(' '), EN = 'Anna Annie Ann Amy Alan Alex Alice Adrian Anson Alvaro Andrew Agnes Ashley Abby Adam Oscar Austin Oliver Audrey Olivia'.split(' ');
  const forms = (w: string) => [w, ...['ने', 'ला', 'ची', 'चा', 'साठी', 'सोबत', 'बाई', 'जी', 'ताई', 'को', 'का'].map(e => w + e), w.replace(/^[ॲऍ]/, 'अ'), w.replace(/^[ॲऍ]/, 'ऍ'), w.replace(/^[ॲऍ]/, 'अॅ'), w.replace(/^[ॲऍ]/, 'ए'), w.replace(/^[ॲऍ]/, 'ऐ'), w.replace(/^[ॲऍ]/, 'आ'), w.replace(/^ऑ/, 'ओ'), w.replace(/^ऑ/, 'औ'), w.replace(/^ऑ/, 'आ'), w.replace(/^ऑ/, 'अ'), w.replace(/ा$/, 'े'), w.replace(/ा$/, 'ेचा'), w.replace(/ी$/, 'ि')];
  const out: string[] = []; let n = 0; const c = { lost: 0, won: 0, both: 0, none: 0 }, hit = (x: App) => x.certain || x.ask.length > 0;
  for (const name of [...N, ...EN]) for (const w of new Set([...N.flatMap(forms), ...N.flatMap(x => forms(x.replace(/^[ॲऍ]/, 'ए').replace(/^ऑ/, 'ओ')))])) { n++; const t = `आज ${w} के साथ`, p = a.namesIn(t, [name]), q = b.namesIn(t, [name]); const k = hit(p) ? (hit(q) ? 'both' : 'lost') : hit(q) ? 'won' : 'none'; c[k]++; if (k === 'lost') out.push(`LOST ${name} | ${w}`); }
  writeFileSync('/tmp/w7/sxb/short-lost.txt', [`${n} pairs of a name and a word: ${JSON.stringify(c)}`, ...out].join('\n') + '\n'); expect(n).toBeGreaterThan(100);
}, 200000);
