// P326, line 6 of section 10: api/coach-head.ts itself, against the local database (54321) and the built app (18092). Expected: Q321b-v65-section10/EXPECTED.md L6. From the root: node testing/v6/p326/head.mts <out folder>
import { runnerImport } from 'vite';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, statSync, existsSync } from 'node:fs';
const OUT = process.argv[2]; const say = (id: string, x: unknown) => { const l = `${id}: ${typeof x === 'string' ? x : JSON.stringify(x)}`; console.log(l.slice(0, 900)); appendFileSync(`${OUT}/head.log`, l + '\n'); };
const { handleCoachHead } = (await runnerImport<any>('./api/coach-head.ts', { configFile: false, logLevel: 'error' })).module;
const ORIGIN = 'https://coach.example.test', DB = 'http://127.0.0.1:54321', KEY = 'sb_publishable_example_public_test_key';
type Way = 'ok' | 'slow' | 'refused' | 'nonsense' | 'down' | 'slow-extra';
const net = (how: Way) => async (u: string, i: any = {}) => { if (u.startsWith(ORIGIN)) return fetch(u.replace(ORIGIN, 'http://127.0.0.1:18092'));
  if (how === 'slow' || (how === 'slow-extra' && u.endsWith('v6_page_extra'))) await new Promise((ok, no) => { const t = setTimeout(ok, 20000); i.signal?.addEventListener('abort', () => { clearTimeout(t); no(new Error('aborted')); }); });
  if (how === 'refused') return new Response('{"message":"no"}', { status: 401 }); if (how === 'nonsense') return new Response('[["<script>",7],null]', { status: 200 }); if (how === 'down') throw new TypeError('fetch failed'); return fetch(u, i); };
const ask = async (ref: string, how: Way = 'ok', host = 'coach.example.test') => { const t = Date.now(), r: Response = await handleCoachHead(new Request(`${ORIGIN}/api/coach-head?ref=${encodeURIComponent(ref)}`, { headers: { host } }), { fetch: net(how), supabaseUrl: DB, key: KEY, trusted: [ORIGIN] }), html = await r.text(), head = html.split('</head>')[0];
  const m = (p: string) => new RegExp(`<meta[^>]*(?:property|name)="${p}"[^>]*content="([^"]*)"`).exec(head)?.[1] ?? null; return { status: r.status, ms: Date.now() - t, title: /<title>([^<]*)/.exec(head)?.[1], ogTitle: m('og:title'), desc: m('og:description'), image: m('og:image'), w: m('og:image:width'), h: m('og:image:height'), images: (head.match(/property="og:image"/g) ?? []).length, url: m('og:url'), robots: m('robots'), keep: r.headers.get('cache-control'), head }; };
const size = (f: string) => { const b = readFileSync(f); if (b[0] === 0xff) { let i = 2; while (i < b.length) { const c = b[i + 1], l = b.readUInt16BE(i + 2); if (c >= 0xc0 && c <= 0xcf && c !== 0xc4 && c !== 0xc8 && c !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } } return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const SUB = ['drawing', 'phonetics', 'gymnastics', 'football', 'cricket', 'dance', 'music', 'martial_arts', 'skating', 'arts'];
const code = `import sys,json; sys.path.insert(0,'testing/v6/accept3')
from seed import *
r={}
def page(tag,name,sub,g,area='Mylapore',age='5 – 12 years',off=False):
    o=coach(tag,name,(sub,),g); must(o.rpc('ensure_coach_page_draft',p_activity='Classes',p_about='A calm class for beginners.',p_age_group=age,p_area=area,p_price_note='')); sql(f"update coach_profile set call_name='{name.split()[0]}' where user_id='{o.id}'"); must(o.rpc('publish_coach_page'))
    s=sql(f"select coalesce(s.slug,'-')||' '||p.token from coach_page_snapshots s join coach_pages p using (user_id) where user_id='{o.id}'")[0]
    if off: must(o.rpc('unpublish_coach_page'))
    r[tag]=[s,name,o.id]
subs=${JSON.stringify(SUB)}
for n,s in enumerate(subs):
    page('f'+str(n),'Asha '+['Rao','Menon','Iyer','Das','Nair','Pillai','Bose','Sen','Khan','Gill'][n],s,'F'); page('m'+str(n),'Vikram '+['Rao','Menon','Iyer','Das','Nair','Pillai','Bose','Sen','Khan','Gill'][n],s,'M')
page('noarea','Leela Rao','drawing','F','','5 – 12 years'); page('noage','Mira Rao','drawing','F','Mylapore',''); page('neither','Nila Rao','drawing','F','','')
page('unknown','Omar Khan','chess','M'); page('closed','Zubeida Closedname','drawing','F',off=True)
print(json.dumps(r))`;
const seeded = JSON.parse(execFileSync('python3', ['-c', code], { encoding: 'utf8', maxBuffer: 1e7 }).trim().split('\n').pop()!); const slug = (t: string) => String(seeded[t][0]).split(' ')[0], tok = (t: string) => String(seeded[t][0]).split(' ')[1];
let bad = 0; const seen = new Set<string>();
for (const [n, s] of SUB.entries()) for (const g of ['f', 'm']) { const r = await ask(slug(g + n)), f = (r.image ?? '').replace(ORIGIN, 'public'), want = `link-${s}-${g === 'f' ? 'female' : 'male'}.`, ok = f.includes(want) && existsSync(f), d = ok ? size(f) : null, kb = ok ? Math.round(statSync(f).size / 1024) : 0, first = g === 'f' ? 'Asha' : 'Vikram'; seen.add(f); const good = ok && d![0] === 1200 && d![1] === 630 && kb < 300 && r.images === 1 && !!r.ogTitle?.includes(first); if (!good) bad++; say(`L6-01 ${s} ${g}`, [good ? 'ok' : 'WRONG', r.ogTitle, r.image, d, kb, r.images, r.w, r.h]); }
say('L6-01 different pictures', seen.size); say('L6-01 wrong', bad); const a = await ask(slug('f0')); say('L6-01 whole head', a.head.match(/<(title|meta|link)[^>]*(og:|twitter|description|canonical|robots|title)[^>]*>[^<]*/g)?.join('\n')); say('L6-01 by the long link', { ...(await ask(tok('f0'))), head: undefined });
const show = (r: any, name = '') => ({ ...r, head: undefined, namesTheCoach: name ? r.head.includes(name) : undefined });
for (const t of ['noarea', 'noage', 'neither']) say(`L6-03 ${t}`, show(await ask(slug(t))));
say('L6-02 unknown subject', show(await ask(slug('unknown')))); say('L6-02 closed', show(await ask(slug('closed')), 'Zubeida')); say('L6-02 closed long link', show(await ask(tok('closed')), 'Zubeida')); say('L6-02 unknown address', show(await ask('nobody-drawing'))); say('L6-02 bad address', show(await ask('../../x"><script>')));
for (const h of ['slow', 'slow-extra', 'refused', 'nonsense', 'down'] as Way[]) say(`L6-02 database ${h}`, show(await ask(slug('f0'), h), 'Asha')); say('L6-02 foreign host', show(await ask(slug('f0'), 'ok', 'evil.example')));
say('L6-04 kept', { live: a.keep, closed: (await ask(slug('closed'))).keep, unknown: (await ask('nobody-drawing')).keep, slowExtra: (await ask(slug('f0'), 'slow-extra')).keep, down: (await ask(slug('f0'), 'down')).keep });
process.exit(0);
