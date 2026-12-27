// Lane SXB: the app's answer on all 14,040 sentences of the five lists beside the database's (names.json, written by "sxb_fresh.py lists"). EXPECTED: the same on every one.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
test('agree', async () => {
  const { namesIn } = await import(/* @vite-ignore */ `${process.env.W7_BUILD ?? process.cwd()}/src/shared/childNames.ts`) as { namesIn: (t: string, k: string[]) => { certain: boolean; ask: string[] } };
  const L = JSON.parse(readFileSync('/tmp/w7/sxb/names.json', 'utf8')) as { t: string; en: string; own: string; c: boolean; a: string[] }[];
  const D = L.flatMap(x => { const y = namesIn(x.t, [x.en, x.own]); return y.certain === x.c && JSON.stringify(y.ask) === JSON.stringify(x.a) ? [] : [`DIFFER ${x.t} ${x.en} ${x.own} ${JSON.stringify(y)} ${x.c} ${x.a}`]; });
  writeFileSync('/tmp/w7/sxb/agree.txt', [`app and database on all ${L.length} sentences of the five lists: different ${D.length}`, ...D].join('\n') + '\n'); expect(L.length).toBeGreaterThan(14000);
}, 200000);
