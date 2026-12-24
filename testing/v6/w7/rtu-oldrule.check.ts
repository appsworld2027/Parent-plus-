// Lane RTU, last round's: the rule with two levels (namesIn, mayNameAChild) and the database's name_check, on the lists in rts-lists.ts. Counts sent, asked, refused; lines where app and database differ.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CLASS, FRESH, OTHERS, SAY, THIRTY } from './rtu-oldlists';
const S = '/tmp/claude-0/s/088294314898/scratchpad/', W = process.env.W7_BUILD ?? `${S}w20`;
type Q = { text: string; names: string[]; own: string | null; tag: string }; type A = { certain: boolean; ask: string[] };
const db = (list: Q[]): A[] => JSON.parse(execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt'], { encoding: 'utf8', maxBuffer: 1e8, input: `select jsonb_agg(jsonb_build_object('certain',n.certain,'ask',n.ask) order by i) from jsonb_array_elements($j$${JSON.stringify(list)}$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'text', array(select jsonb_array_elements_text(x->'names')), case when x->>'own' is null then '{}' else array[x->>'own'] end) n;` }));
const said = (a: A) => (a.certain ? 'refused' : a.ask.length ? 'asked' : 'SENT');
test('lists', async () => {
  const { namesIn } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`), old = await import(/* @vite-ignore */ `${W}/tests/names-tester-cases.ts`); const out: string[] = [];
  const run = (title: string, list: Q[], print: (r: string) => boolean) => { const sql = db(list), n: Record<string, number> = { refused: 0, asked: 0, SENT: 0 }; let differ = 0;
    list.forEach((q, i) => { const app = namesIn(q.text, q.names, q.own) as A & { word?: string }, a = said(app), d = said(sql[i]); n[d]++; if (JSON.stringify([app.certain, app.ask]) !== JSON.stringify([sql[i].certain, sql[i].ask])) { differ++; out.push(`DIFFER ${q.text} app ${JSON.stringify(app)} database ${JSON.stringify(sql[i])}`); } if (print(d)) out.push(`${d} | ${q.tag} | ${q.text} | ${app.word ?? sql[i].ask.join(' + ')}${q.names.length > 2 ? ` | because of ${q.names.filter(k => { const r = namesIn(q.text, [k]); return r.certain || r.ask.length; }).join(', ')}` : ''}`); });
    out.push(`== ${title}: ${list.length} | refused ${n.refused} | asked ${n.asked} | sent ${n.SENT} | app and database differ ${differ}`); return n; };
  for (const g of ['NEW', 'MIXED', 'LISTED', 'TWO'] as const) run(`last round ${g}`, old[g].map(([c, t, k, own]: string[]) => ({ text: t, names: own ? [c, own] : [c], own: own ?? null, tag: `${c} ${k ?? ''}` })), r => r === 'SENT');
  for (const l of Object.keys(old.EVERYDAY)) run(`last round everyday ${l}`, old.EVERYDAY[l].map((t: string) => ({ text: t, names: old.EVERYDAY_NAMES[l].split(','), own: null, tag: l })), r => r !== 'SENT');
  run('fresh names', FRESH.map(([c, t, k, own]) => ({ text: t, names: own ? [c, own] : [c], own: own ?? null, tag: `${c}${own ? ` for ${own}` : ''} | ${k}` })), () => true);
  for (const l of Object.keys(SAY)) run(`everyday ${l}`, SAY[l].map(t => ({ text: t, names: CLASS[l].split(','), own: null, tag: l })), r => r !== 'SENT');
  run('typed in English, message in Devanagari', THIRTY.map(([a, d]) => ({ text: `${d} ने अच्छा गाया`, names: [a], own: null, tag: a })), r => r !== 'SENT');
  run('typed in Devanagari, message in English', THIRTY.map(([a, d]) => ({ text: `${a} sang well today`, names: [d], own: null, tag: d })), r => r !== 'SENT');
  run('typed in English, message in another script', OTHERS.map(([a, , t]) => ({ text: t, names: [a], own: null, tag: a })), r => r !== 'SENT');
  run('typed in another script, message in English', OTHERS.map(([a, d]) => ({ text: `${a} sang well today`, names: [d], own: null, tag: d })), r => r !== 'SENT');
  writeFileSync(`${S}rtu/rule.txt`, out.join('\n') + '\n'); console.log(out.join('\n')); expect(out.length).toBeGreaterThan(10);
});
test('speed: 2000 letters against 200 children', async () => {
  const { namesIn } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`); const out: string[] = [];
  const F = THIRTY.map(x => x[0]), D = THIRTY.map(x => x[1]), L = 'Patil Sharma Verma Iyer Menon Khan Singh Gupta Joshi Nair'.split(' '), LD = 'पाटील शर्मा वर्मा जोशी सिंह गुप्ता कदम माने राणे जाधव'.split(' ');
  const kids = Array.from({ length: 200 }, (_, i) => (i % 2 ? `${F[i % 30]} ${L[i % 10]}` : `${D[i % 30]} ${LD[(i * 7) % 10]}`)), fill = (a: string[]) => { let t = ''; for (let i = 0; t.length < 2000; i++) t += a[i % a.length] + '. '; return t.slice(0, 2000); };
  for (const [n, t] of Object.entries({ English: fill(SAY.English), Hindi: fill(SAY.Hindi), Tamil: fill(SAY.Tamil), 'five languages': fill(Object.values(SAY).flatMap(x => x.slice(0, 4))) })) {
    const a: number[] = []; let r: A; for (let i = 0; i < 5; i++) { const s = performance.now(); r = namesIn(t, kids); a.push(performance.now() - s); }
    const b: number[] = []; let q: A[]; for (let i = 0; i < 3; i++) { const s = performance.now(); q = db([{ text: t, names: kids, own: null, tag: '' }]); b.push(performance.now() - s); }
    out.push(`${n} | ${t.length} letters, ${kids.length} children | app ms ${a.map(Math.round).join(' ')} | database ms with psql start ${b.map(Math.round).join(' ')} | ${said(r!)} ${said(q![0])}`);
  }
  writeFileSync(`${S}rtu/speed.txt`, out.join('\n') + '\n'); console.log(out.join('\n')); expect(out.length).toBe(4);
});
