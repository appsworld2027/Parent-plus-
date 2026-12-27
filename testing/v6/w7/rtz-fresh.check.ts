// Lane RTZ: 60 common names no earlier list holds, both ways, and 60 everyday sentences beside all 60 names. Written before the run.
// Expected: every name asked or refused; sentences mostly silent, never refused; words that are also a name asked, never refused while the list is in the other script. App and database agree on every line.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const S = '/tmp/claude-0/s/088294314898/scratchpad/', D: { names: [string, string, string][]; sentences: string[]; words: string[] } = JSON.parse(readFileSync(`${S}rtz/fresh.json`, 'utf8'));
type Q = { t: string; n: string[] };
const db = (l: Q[]): { c: boolean; a: string[] }[] => JSON.parse(execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt'], { encoding: 'utf8', maxBuffer: 1e8, input: `select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask) order by i) from jsonb_array_elements($j$${JSON.stringify(l)}$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t', array(select jsonb_array_elements_text(x->'n'))) n;` }));
test('fresh', async () => {
  const { namesIn } = await import(/* @vite-ignore */ `${S}w24/src/shared/childNames.ts`), out: string[] = [], sum: string[] = [];
  const run = (title: string, l: Q[]) => {
    const d = db(l), c = { silent: 0, asked: 0, refused: 0 }; let differ = 0;
    l.forEach((q, i) => { const a = namesIn(q.t, q.n), k = d[i].c ? 'refused' : d[i].a.length ? 'asked' : 'silent', same = a.certain === d[i].c && JSON.stringify(a.ask) === JSON.stringify(d[i].a); c[k]++; if (!same) differ++; out.push(`${k}${same ? '' : ' DIFFER app ' + JSON.stringify(a)} | ${title} | ${q.n.length > 1 ? 'all' : q.n[0]} | ${q.t} | ${d[i].a.join(' + ')}`); });
    sum.push(`== ${title}: ${l.length} | silent ${c.silent} | asked ${c.asked} | refused ${c.refused} | app and database differ ${differ}`);
  };
  const N = D.names, en = N.map(n => n[0]), hi = N.map(n => n[1]);
  run('list English, message in the script', N.map(n => ({ n: [n[0]], t: n[2] }))); run('list in the script, message English', N.map(n => ({ n: [n[1]], t: `${n[0]} sang well today` })));
  run('list in the script, small letters', N.map(n => ({ n: [n[1]], t: `well done ${n[0].toLowerCase()}` }))); run('same script with ending', N.map(n => ({ n: [n[1]], t: n[2] }))); run('list English, with ben', N.map(n => ({ n: [n[0]], t: `${n[0]}ben helped` })));
  run('60 sentences beside 60 names in English', D.sentences.map(t => ({ n: en, t }))); run('60 sentences beside 60 names in the script', D.sentences.map(t => ({ n: hi, t }))); run('words that are a name too, list English', D.words.map(t => ({ n: en, t }))); run('words that are a name too, list in the script', D.words.map(t => ({ n: hi, t })));
  writeFileSync(`${S}rtz/fresh.txt`, [...sum, ...out].join('\n') + '\n'); console.log(sum.join('\n')); expect(out.length).toBe(450);
});
