// Lane SXB: the name check of this build (w36) beside the one of commit efdfcbb3b, on every text the other checks use and on 60,000 made-up ones (children who have left, own names, initials, mixed letters, endings).
// EXPECTED: the new check looks names up instead of walking through them (13778), so it may only differ where 13762 (short e and o at the start of a word) explains it. Every other difference is a fault.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const NEW = '/tmp/w7/w36', OLD = '/tmp/w7/sxb/old';
type Kid = string | { name: string; left: true }; type App = { certain: boolean; ask: string[]; word?: string }; type Q = { t: string; n: string[]; o: string[] };
type Mod = { namesIn: (t: string, k: Kid[], own?: string | null) => App; namesAChild: (t: string, k: Kid[], own?: string | null) => boolean; mayNameAChild: (t: string, k: Kid[], own?: string | null) => boolean };
let seed = 20261225; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
test('old and new check', async () => {
  const a = await import(/* @vite-ignore */ `${OLD}/src/shared/childNames.ts`) as Mod, b = await import(/* @vite-ignore */ `${NEW}/src/shared/childNames.ts`) as Mod;
  const out: string[] = [], diff: { t: string; k: Kid[]; own: string | null; d: string }[] = []; let n = 0; const hits = { refused: 0, asked: 0, silent: 0 };
  const run = (t: string, k: Kid[], own: string | null) => {
    n++; const x = a.namesIn(t, k, own), y = b.namesIn(t, k, own); hits[x.certain ? 'refused' : x.ask.length ? 'asked' : 'silent']++;
    const d = [JSON.stringify(x) === JSON.stringify(y) ? '' : `namesIn ${JSON.stringify(x)} -> ${JSON.stringify(y)}`, ...(['namesAChild', 'mayNameAChild'] as const).map(f => { const p = a[f](t, k, own), q = b[f](t, k, own); return p === q ? '' : `${f} ${p} -> ${q}`; })].filter(Boolean).join('; ');
    if (d) diff.push({ t, k, own, d });
  };
  const L = JSON.parse(readFileSync('/tmp/w7/sxb/texts.json', 'utf8')) as { t: string; en: string; own: string; f: string }[], H = JSON.parse(readFileSync('/tmp/w7/rva/hard.json', 'utf8')) as Q[];
  for (const x of L) { run(x.t, [x.en, x.own], null); run(x.t, [x.en], null); run(x.t, [{ name: x.en, left: true }, { name: x.own, left: true }], null); run(x.t, ['Mira Sen', 'मीरा सेन'], `${x.en} ${x.own}`); }
  out.push(`lists: ${n} texts, different ${diff.length}`);
  for (const h of H) run(h.t, h.n.map(x => (x.startsWith('\u0002') ? { name: x.slice(1), left: true as const } : x)), h.o[0] ?? null);
  const E = JSON.parse(readFileSync('/tmp/w7/rva/everyday.json', 'utf8')) as { say: Record<string, string[]>; classes: Record<string, string[][]> };
  for (const said of Object.values(E.say)) for (const list of Object.values(E.classes)) for (const t of said) { const all = list.flat(); run(t, all, null); run(t, all, all[0]); run(t, all.map((x, i) => (i % 2 ? x : { name: x, left: true as const })), null); }
  out.push(`with hard and everyday: ${n} texts, different ${diff.length}`);
  const EN = [...new Set(L.map(x => x.en))], OWN = [...new Set(L.map(x => x.own))], ANY = [...EN, ...OWN], FORMS = L.map(x => x.f), LAST = ['Das', 'Sen', 'Roy', 'Shah', "D'Souza", 'K', 'K.', 'De Souza', 'दास', 'सेन', 'राव', 'शाह', 'Khan', 'خان', 'Al-Amin', 'Nair', 'S.R.', 'Rohan', 'Kabir'], WORDS = [...Object.values(E.say).flat().flatMap(t => t.split(' ')), 'said', 'and', 'Class', 'update:', '#Team', 'और', 'आज', 'sang', '.', ',', 'Mira', 'साथ'];
  const nameOf = () => { const r = rnd(); return r < .35 ? pick(ANY) : r < .75 ? `${pick(ANY)} ${pick(LAST)}` : r < .82 ? `${pick(['R.', 'S', 'K.', 'A.B.', 'Md.', 'Baby', 'Sri'])} ${pick(ANY)}` : r < .9 ? `${pick(ANY)} ${pick(ANY)}` : r < .95 ? `${pick(ANY)}-${pick(ANY)}` : `${pick(ANY)} ${pick(ANY)} ${pick(LAST)}`; };
  const made: { t: string; k: Kid[]; own: string | null }[] = [];
  for (let i = 0; i < 60000; i++) {
    const names = Array.from({ length: 1 + Math.floor(rnd() * 14) }, nameOf), kids = names.map(x => (rnd() < .2 ? { name: x, left: true as const } : x)), own = rnd() < .4 ? (rnd() < .3 ? `${nameOf()}\u0003${pick(names)}` : pick(names)) : null;
    const bit = () => { const r = rnd(), m = pick(names); return r < .3 ? m : r < .5 ? pick(m.split(' ')) : r < .6 ? `${pick(m.split(' '))}${pick(["'s", 's', 'ने', 'को', 'bhai', '।', '!', 'ji', 'ભાઈ', 'வின்', ',', 'র'])}` : r < .66 ? m.toLowerCase() : r < .7 ? m.toUpperCase() : r < .74 ? m.replace(/ /g, '') : r < .78 ? m.split(' ').reverse().join(' ') : r < .84 ? pick(FORMS) : pick(ANY); };
    const t = Array.from({ length: 3 + Math.floor(rnd() * 7) }, () => (rnd() < .22 ? bit() : pick(WORDS))).join(rnd() < .05 ? '-' : ' '); run(t, kids, own); made.push({ t, k: kids, own });
  }
  out.push(`with 60,000 made-up ones: ${n} texts, different ${diff.length} | old: refused ${hits.refused}, asked ${hits.asked}, silent ${hits.silent}`);
  const short = /ऍ|अॅ|ॲ|ऎ|ऒ|ऑ|आॅ|अॉ|अॆ|अॊ|आे|अे|अो|এ|\u0A05\u0A48|ॅ/; const other = diff.filter(d => !short.test(d.t + JSON.stringify(d.k) + (d.own ?? '')));
  out.push(`different and no short e or o in it: ${other.length}`, ...[...other.slice(0, 60), ...diff.filter(d => !other.includes(d)).slice(0, 80)].map(d => `${d.d} | ${d.t} | ${JSON.stringify(d.k).slice(0, 300)} | own ${d.own}`));
  writeFileSync('/tmp/w7/sxb/old-new.txt', out.join('\n') + '\n'); console.log(out.slice(0, 4).join('\n'));
  // The database on 3,000 of the same made-up texts.
  const some = made.filter((_, i) => i % 20 === 0), D: string[] = []; let same = 0;
  for (let i = 0; i < some.length; i += 250) {
    const part = some.slice(i, i + 250), list = part.map(x => ({ t: x.t, n: x.k.map(c => (typeof c === 'string' ? c : `\u0002${c.name}`)), o: x.own ? [x.own] : [] }));
    const r = JSON.parse(execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt'], { encoding: 'utf8', maxBuffer: 1e8, input: `select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask) order by i) from jsonb_array_elements($j$${JSON.stringify(list)}$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t', array(select jsonb_array_elements_text(x->'n')), array(select jsonb_array_elements_text(x->'o'))) n;` })) as { c: boolean; a: string[] }[];
    r.forEach((d, j) => { const x = part[j], y = b.namesIn(x.t, x.k, x.own); if (y.certain === d.c && JSON.stringify(y.ask) === JSON.stringify(d.a)) same++; else D.push(`DIFFER app ${JSON.stringify(y)} database ${JSON.stringify(d)} | ${x.t} | ${JSON.stringify(x.k)} | own ${x.own}`); });
  }
  const line = `app and database on ${some.length} of the made-up ones: the same ${same}, different ${D.length}`; console.log(line);
  writeFileSync('/tmp/w7/sxb/old-new.txt', [...out.slice(0, 3), line, ...D.slice(0, 40), ...out.slice(3)].join('\n') + '\n'); expect(n).toBeGreaterThan(60000);
}, 900000);
