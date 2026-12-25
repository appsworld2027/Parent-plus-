// Lane SXB (after svc-everyday.check.ts, shared database, build w36): how often the rule asks and refuses when every child of the class has the coach's spelling, and whether app and database say the same.
// The everyday sentences of rtu-everyday and rtq-words (written out by rva_everyday.py); no sentence is meant to name a child.
// EXPECTED: refused only where a word is exactly a child's name; app and database agree on every line, also on the sentences of rva_names.py and rva_hard.py.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const S = '/tmp/w7/', W = process.env.W7_BUILD ?? '/tmp/w7/w36';
const read = <T,>(f: string) => JSON.parse(readFileSync(`${S}rva/${f}.json`, 'utf8')) as T;
const COL: Record<string, number> = { Hindi: 1, Marathi: 1, Gujarati: 2, Tamil: 3 }, SCRIPT: Record<string, string> = { English: 'latin', Hindi: 'devanagari', Marathi: 'devanagari', Gujarati: 'gujarati', Tamil: 'tamil' };
type Q = { t: string; n: string[]; o: string[] }; type D = { c: boolean; a: string[] }; type App = { certain: boolean; ask: string[]; word?: string };
const db = (l: Q[]): D[] => JSON.parse(execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-d', 'postgres', '-qAt'], { encoding: 'utf8', maxBuffer: 1e8, input: `select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask) order by i) from jsonb_array_elements($j$${JSON.stringify(l)}$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t', array(select jsonb_array_elements_text(x->'n')), array(select jsonb_array_elements_text(x->'o'))) n;` }));
const same = (a: App, d: D) => a.certain === d.c && JSON.stringify(a.ask) === JSON.stringify(d.a);
test('everyday sentences beside children with spellings; app and database', async () => {
  const { namesIn, knowSpellings, childNamesOf, forgetNames } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`);
  const { say, classes } = read<{ say: Record<string, string[]>; classes: Record<string, string[][]> }>('everyday');
  const out: string[] = [], lines: string[] = [], differs: string[] = [], words = new Map<string, number>(); let compared = 0;
  for (const [l, said] of Object.entries(say)) {
    const all = [0, 0, 0, 0, 0, 0];
    for (const [c, list] of Object.entries(classes)) {
      const kids = list.map((k, i) => (l === 'English' ? { id: `k${i}`, name: k[1], spelt: k[0] } : { id: `k${i}`, name: k[0], spelt: k[COL[l]] })), n = [0, 0, 0, 0, 0, 0]; forgetNames();
      const bare = said.map(t => namesIn(t, childNamesOf(kids)) as App);
      knowSpellings(kids.map(k => ({ student: k.id, script: SCRIPT[l], written: k.spelt })), 'a'); const names = childNamesOf(kids) as string[], sql = db(said.map(t => ({ t, n: names, o: [] })));
      said.forEach((t, i) => {
        const d = sql[i], a = namesIn(t, names) as App; compared++; if (!same(a, d)) differs.push(`DIFFER ${t} ${JSON.stringify(a)} ${JSON.stringify(d)}`);
        n[d.c ? 2 : d.a.length ? 1 : 0]++; n[bare[i].certain ? 5 : bare[i].ask.length ? 4 : 3]++; if (!d.c && !d.a.length) return;
        const why = kids.filter(k => { const y = namesIn(t, childNamesOf([k])) as App; return y.certain || y.ask.length; }).map(k => `${k.name}/${k.spelt}`).join(', '), w = `${l}: ${d.c ? `refused “${a.word ?? '?'}”` : `asked “${d.a.join('” “')}”`} (${why})`;
        words.set(w, (words.get(w) ?? 0) + 1); lines.push(`${c} | ${t} | ${w}`);
      });
      out.push(`${l}, ${c}: ${said.length} sentences: sent ${n[0]}, asked ${n[1]}, refused ${n[2]} | without spellings ${n.slice(3).join(', ')}`); n.forEach((v, i) => { all[i] += v; });
    }
    out.push(`== ${l}: sent ${all[0]}, asked ${all[1]}, refused ${all[2]} | without spellings ${all.slice(3).join(', ')}`);
  }
  forgetNames();
  const N = (JSON.parse(readFileSync('/tmp/w7/sxb/names.json', 'utf8')) as { t: string; en: string; own: string }[]).filter((_, i) => i % 12 === 0), H = read<Q[]>('hard');
  const more: Q[] = [...N.map(x => ({ t: x.t, n: [x.en, x.own], o: [] })), ...N.map(x => ({ t: x.t, n: ['Mira Sen', 'मीरा सेन'], o: [`${x.en} ${x.own}`] })), ...H.filter(x => x.o.length < 2)];
  db(more).forEach((d, i) => {
    const q = more[i], kids = q.n.map(x => (x.startsWith('\u0002') ? { name: x.slice(1), left: true } : x)), a = namesIn(q.t, kids, q.o[0] ?? null) as App;
    compared++; if (!same(a, d)) differs.push(`DIFFER ${JSON.stringify(q)} app ${JSON.stringify(a)} database ${JSON.stringify(d)}`);
  });
  out.push(`== app and database compared on ${compared} texts, different ${differs.length}`);
  writeFileSync(`${S}sxb/everyday.txt`, [...out, ...differs, ...[...words].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${n} x ${w}`), ...lines].join('\n') + '\n'); expect(compared).toBeGreaterThan(3000);
}, 600000);
