// How well a coach's words are read into classes: the fixed rules beside the AI, on the same sentences (07-V6.4-CHANGES section 8, line 2). It measures; it changes nothing and is tuned to nothing.
//   node testing/v6/v64/read-rate.mts <sentences.json>              the fixed rules only, no connection
//   GROQ_API_KEY=... node testing/v6/v64/read-rate.mts <file> --ai  the AI too: the rules, form, model and checks of the function week-read itself. Fictional sentences only (05-DECISIONS section 22).
//   --save raw.json   keep the AI's raw answers (with --ai)   --saved raw.json   score kept answers again, nothing is asked: the same answers beside another version of the checks
//   --every 7   seconds between two questions (free plan: 10 a minute)   --only S01,S02   --show   what was read, for each sentence that is not whole
// Exit: 0 measured, 1 the AI is worse than the fixed rules or did not answer everything, 2 not started.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

type Mark = 'name' | 'days' | 'time';
export type Found = { name: string; days: string[]; start: string | null; end: string | null; place: string | null; worked_out: Mark[] };
/** Other right answers, by the class name in `expect`: whole values. `my_class_ok`: "My class", marked, is right too. */
type Accept = { names?: Record<string, string[]>; start?: Record<string, (string | null)[]>; days?: Record<string, string[][]>; place?: Record<string, (string | null)[]>; worked_out?: Record<string, Mark[][]>; my_class_ok?: string[]; note?: string };
export type Sentence = { id: string; kind: string; way: 'voice' | 'photo' | 'text'; text: string; expect: Found[]; accept?: Accept };
export type Score = { right: number; wrong: number; missed: number; invented: number; /** Right classes whose marks are right too. */ marks: number };

const MY_CLASS = 'my class', WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const plain = (s: string | null) => (s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase(), list = (l: readonly string[]) => [...new Set(l)].sort().join();
const later = (t: string) => { const n = Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) + 60; return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };
/** The same class said in several entries is one, with all the days. */
function whole(all: readonly Found[]): Found[] {
  const by = new Map<string, Found>();
  for (const f of all) { const k = [plain(f.name), f.start, f.end, plain(f.place)].join('|'), had = by.get(k); if (had) { had.days = WEEK.filter(d => had.days.includes(d) || f.days.includes(d)); had.worked_out = [...new Set([...had.worked_out, ...f.worked_out])]; } else by.set(k, { ...f, days: [...f.days], worked_out: [...f.worked_out] }); }
  return [...by.values()];
}
export function score(s: Sentence, read: readonly Found[]): Score {
  const a = s.accept ?? {}, found = whole(read), left = new Set(found), out: Score = { right: 0, wrong: 0, missed: 0, invented: 0, marks: 0 };
  const own = (e: Found, f: Found) => {
    const mine = !!a.my_class_ok?.includes(e.name) && plain(f.name) === MY_CLASS, name = mine || [e.name, ...(a.names?.[e.name] ?? [])].some(n => plain(n) === plain(f.name)), start = [e.start, ...(a.start?.[e.name] ?? [])].includes(f.start);
    const days = [e.days, ...(a.days?.[e.name] ?? [])].some(d => list(d) === list(f.days)), end = e.end === f.end || (!f.end && !!e.end && !!e.start && e.end === later(e.start)), place = [e.place, ...(a.place?.[e.name] ?? [])].some(p => plain(p) === plain(f.place));
    // `note`: a mark may be left out only where the days are left out.
    const allowed = [e.worked_out, ...(a.note && f.days.length ? [] : a.worked_out?.[e.name] ?? [])].map(m => (mine ? [...m, 'name'] : m));
    return { all: name && start && days && end && place, marks: allowed.some(m => list(m) === list(f.worked_out)), near: name ? 8 + (start ? 2 : 0) + (days ? 2 : 0) + (end ? 1 : 0) : start && f.start && f.days.some(d => e.days.includes(d)) ? 1 : 0 };
  };
  const open = new Set(whole(s.expect));
  const pairs = [...open].flatMap(e => found.map(f => ({ e, f, ...own(e, f) }))).filter(p => p.near).sort((x, y) => Number(y.all) - Number(x.all) || y.near - x.near);
  for (const p of pairs) if (open.has(p.e) && left.has(p.f)) { open.delete(p.e); left.delete(p.f); if (p.all) { out.right++; if (p.marks) out.marks++; } else out.wrong++; }
  return { ...out, missed: open.size, invented: left.size };
}

type Kept = { ms?: number; /** Which model answered: the second one when the first was full. */ model?: string; status?: number; /** Tokens of the question and of the answer. */ tokens?: [number, number]; answer: unknown };
type Reader = { name: string; read(s: Sentence): Promise<Found[] | null> };
async function main(args: string[]): Promise<number> {
  const value = (flag: string) => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; }, file = args[0], ask_ = args.includes('--ai'), saved = value('--saved'), ai = ask_ || !!saved, key = process.env.GROQ_API_KEY ?? '';
  if (!file || file.startsWith('--')) { console.error('Give the file with the sentences.'); return 2; }
  if (ask_ && !key) { console.error('--ai needs GROQ_API_KEY in the environment. Nothing was asked.'); return 2; }
  const only = value('--only')?.split(','), every = Number(value('--every') ?? 7) * 1000, sentences = (JSON.parse(readFileSync(file, 'utf8')) as { sentences: Sentence[] }).sentences.filter(s => !only || only.includes(s.id));
  const { runnerImport } = await import('vite'), load = async <T,>(path: string) => (await runnerImport<T>(path, { configFile: false, logLevel: 'error' })).module;
  const drafts = await load<typeof import('../../../src/v6/week/drafts')>('./src/v6/week/drafts.ts');
  type Draft = ReturnType<typeof drafts.readByRules>[number];
  const asFound = (all: Draft[]): Found[] => all.map(({ chk, ...d }) => ({ ...d, worked_out: (['name', 'days', 'time'] as const).filter(m => chk[m]) }));
  let raw: Record<string, Kept> = {};
  const readers: Reader[] = [{ name: 'fixed rules', read: async s => asFound(drafts.readByRules(s.text)) }];
  if (ai) {
    const { createGroqReader } = await load<typeof import('../../../supabase/functions/week-read/reader')>('./supabase/functions/week-read/reader.ts'), { checkClasses } = await load<typeof import('../../../supabase/functions/week-read/check')>('./supabase/functions/week-read/check.ts');
    const wait = (ms: number) => new Promise(ok => setTimeout(ok, ms)); if (saved) raw = JSON.parse(readFileSync(saved, 'utf8')); let next = 0, status = 0, tokens: [number, number] | undefined, model = '';
    const seconds = (h: string | null) => [...(h ?? '').matchAll(/([\d.]+)(ms|h|m|s)/g)].reduce((n, [, v, u]) => n + Number(v) * { h: 3600, m: 60, s: 1, ms: 0.001 }[u as 'h' | 'm' | 's' | 'ms'], 0);
    // The free plan counts requests and tokens by the minute; the provider says what is left. A question holds a place for its longest answer.
    const ask = createGroqReader(key, async (url, init) => { const r = await fetch(url, init), left = Number(r.headers.get('x-ratelimit-remaining-tokens') ?? NaN), used = ((await r.clone().json().catch(() => null)) as { usage?: { prompt_tokens: number; completion_tokens: number } } | null)?.usage; status = r.status; model = (JSON.parse(String(init?.body)) as { model: string }).model; tokens = used && [used.prompt_tokens, used.completion_tokens]; next = Math.max(next, Date.now() + 1000 * (r.status === 429 ? Number(r.headers.get('retry-after') ?? 60) + 1 : left < 6000 ? seconds(r.headers.get('x-ratelimit-reset-tokens')) + 1 : 0)); return r; });
    const found = (answer: unknown, s: Sentence) => { const classes = checkClasses(answer, s.text), all = classes && drafts.draftsOf({ classes }); return all ? asFound(all) : null; };
    readers.push({ name: 'AI', async read(s) {
      for (let again = 0; !saved && again < 2; again++) {
        await wait(Math.max(0, next - Date.now())); const from = Date.now(); next = from + every; status = 0; tokens = undefined;
        try { raw[s.id] = { answer: await ask({ words: s.text, way: s.way }, AbortSignal.timeout(14_000)) }; } catch { raw[s.id] = { answer: null }; }
        Object.assign(raw[s.id], { ms: Date.now() - from, status, model, ...(tokens ? { tokens } : {}) }); if (args.includes('--save')) writeFileSync(value('--save')!, JSON.stringify(raw, null, 1)); if (raw[s.id].answer) break;
      }
      return found(raw[s.id]?.answer, s);
    } });
  }
  const row = (...c: (string | number)[]) => c.map((x, i) => String(x)[i < 2 ? 'padEnd' : 'padStart'](i ? (i === 1 ? 10 : 10) : 13)).join(' '), pct = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : '-');
  console.log(row('reader', 'language', 'sentences', 'whole', 'rate', '+ marks', 'rate', 'right', 'wrong', 'missed', 'invented', 'marks', 'no answer'));
  const rates: number[] = [], detail: string[] = []; let silent = 0;
  for (const r of readers) {
    const seen: { s: Sentence; got: Score | null }[] = [];
    for (const s of sentences) {
      const read = await r.read(s), got = read && score(s, read); seen.push({ s, got });
      if (!got || got.wrong + got.missed + got.invented || got.marks < got.right) detail.push(`${r.name}  ${s.id} ${s.kind} ${s.way}: ${got ? `right ${got.right}, wrong ${got.wrong}, missed ${got.missed}, invented ${got.invented}, marks ${got.marks} of ${got.right}\n    said: ${s.text.replace(/\n/g, ' / ')}\n    read: ${JSON.stringify(read)}` : 'no answer'}`);
    }
    for (const kind of ['all', ...new Set(sentences.map(s => s.kind))]) {
      const of = seen.filter(x => kind === 'all' || x.s.kind === kind), sum = (k: keyof Score) => of.reduce((n, x) => n + (x.got?.[k] ?? 0), 0), good = of.filter(x => x.got && !(x.got.wrong + x.got.missed + x.got.invented)), full = good.filter(x => x.got!.marks === x.got!.right).length, mute = of.filter(x => !x.got).length;
      console.log(row(r.name, kind, of.length, good.length, pct(good.length, of.length), full, pct(full, of.length), sum('right'), sum('wrong'), sum('missed'), sum('invented'), `${sum('marks')}/${sum('right')}`, mute));
      if (kind === 'all') { rates.push(good.length); if (r.name === 'AI') silent = mute; }
    }
  }
  const used = Object.values(raw).filter(r => r.tokens);
  if (!ai) console.log(row('AI', 'NOT RUN'));
  if (used.length) { const avg = (n: (r: (typeof used)[number]) => number) => Math.round(used.reduce((a, r) => a + n(r), 0) / used.length), slow = used.map(r => r.ms ?? 0).sort((a, b) => a - b); console.log(`\nA question: ${avg(r => r.tokens![0])} + ${avg(r => r.tokens![1])} tokens on average, at most ${Math.max(...used.map(r => r.tokens![0] + r.tokens![1]))}; ${slow[slow.length >> 1]} ms in the middle, ${slow.at(-1)} ms at most.`); }
  console.log('\nwhole: every class of the sentence right, none missed or invented. + marks: and every "We guessed" right. marks: right classes with the right marks.');
  if (args.includes('--show')) console.log(`\n${detail.join('\n')}`);
  return ai && (silent || rates[1] < rates[0]) ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
