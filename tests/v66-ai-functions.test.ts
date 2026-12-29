// V6.6 (10-V6.6-CHANGES 6.4 to 6.6; section 12 lines 10 and 11): the three functions as the app meets them. The services and the database are answers written in this file. Invented people only.
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { APP_WAITS_MS, ERRORS, LIMITS, REVIEW_FUNCTIONS, SERVER_MS, sortWaitMs } from '../src/contracts/reviewAi';
import { agreements, childNames, reserved, type Deps } from '../supabase/functions/_shared/review/http';
import { createReviewWords } from '../supabase/functions/review-words/handler';
import { createReviewSort } from '../supabase/functions/review-sort/handler';
import { createMomentNotes } from '../supabase/functions/moment-notes/handler';
import { jpeg, mp4, wav, webm } from './support/reviewMedia';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, academy = uuid(1), user = uuid(2), mira = uuid(3), rehan = uuid(4);
const ENV = { REVIEW_WORDS_AI: 'on', REVIEW_SORT_AI: 'on', MOMENT_NOTES_AI: 'on', CLOUDFLARE_ACCOUNT_ID: 'acc00000000000000000', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ZDR_CONFIRMED: 'yes' };
const WORDS = 'Mira was brave on the beam. Marigold corner was loud.', children = [{ id: mira, names: ['Mira Shah'] }, { id: rehan, names: ['Rehan Khan'] }];
const lines = { lines: [{ section: 'student', child: 'Child A', text: 'Brave on the beam', quote: 'Child A was brave on the beam', activity: null, worked: null, skills: [], theme: null }], ideas: [] };
const service = (content: unknown) => async () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }] }));
const heard = (text: string) => async () => new Response(JSON.stringify({ success: true, result: { text, segments: text ? [{ start: 0, text, no_speech_prob: 0, avg_logprob: -0.1, compression_ratio: 1 }] : [] } }));
const note = { title: 'On the beam', happened: [{ at: 3, text: 'Child A steps on the beam' }], points: [] };
const deps = (over: Partial<Deps> = {}): Deps => ({ env: ENV, verifyUser: vi.fn(async (t: string) => (t === 'good' ? { id: user } : null)), coach: vi.fn(async () => new Set([mira, rehan])), names: vi.fn(async () => [{ id: mira, names: ['Mira Shah', 'मीरा'] }, { id: rehan, names: ['Rehan Khan'] }, { id: uuid(7), names: ['Zoya Shaikh', 'ज़ोया'] }]), reserve: vi.fn(async () => 'ok' as const), fetch: vi.fn(service(lines)) as unknown as typeof fetch, ...over });
type Handler = (r: Request) => Promise<Response>;
const send = async (h: Handler, body: BodyInit | null, { token = 'good', method = 'POST' } = {}) => { const r = await h(new Request('https://f.test/x', { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body })); return { status: r.status, body: await r.json(), headers: r.headers }; };
const form = (o: Record<string, string | Blob | Blob[] | undefined>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) for (const x of Array.isArray(v) ? v : [v]) if (x !== undefined) f.append(k, x); return f; };
const blob = (b: Uint8Array, type = 'audio/webm') => new Blob([b as BlobPart], { type });
const wordsForm = (over = {}) => form({ academy, audio: blob(webm({ seconds: 40 })), ...over }), sortBody = (over: object = {}) => JSON.stringify({ academy, words: WORDS, way: 'said', children, activities: [{ key: 'a/1/0', name: 'Beam walk' }], skills: ['Balance'], ...over });
const request = { academy, at: [1, 3, 6], seconds: 7, said: 'Arms out Mira.', wrote: '', subject: 'Gymnastics', theme: 'Balance', activity: null, skills: ['Balance'], children, visible: [mira], none: false };
const stills = [0, 1, 2].map(() => blob(jpeg(1080, 600, { exif: 'GPS here' }), 'image/jpeg')), momentForm = (over: object = {}, picture: Blob[] = stills) => form({ request: JSON.stringify({ ...request, ...over }), picture });
const all: [string, (d: Deps) => Handler, () => BodyInit, unknown][] = [['review-words', createReviewWords, () => wordsForm(), 'Good class.'], ['review-sort', createReviewSort, () => sortBody(), lines], ['moment-notes', createMomentNotes, () => momentForm(), note]];
const good = (name: string, over: Partial<Deps> = {}) => deps({ fetch: vi.fn(name === 'review-words' ? heard('Good class.') : service(name === 'review-sort' ? lines : note)) as unknown as typeof fetch, ...over });
const untouched = (d: Deps) => { expect(d.fetch).not.toHaveBeenCalled(); expect(d.reserve).not.toHaveBeenCalled(); };

let spies: ReturnType<typeof vi.spyOn>[] = [];
beforeEach(() => { spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map(k => vi.spyOn(console, k)); });
afterEach(() => { for (const s of spies) expect(s).not.toHaveBeenCalled(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe.each(all)('%s', (name, create, body) => {
  test('a coach gets an answer, counted once, and nobody may keep it', async () => { const d = good(name), r = await send(create(d), body()); expect(r.status).toBe(200); expect(d.reserve).toHaveBeenCalledExactlyOnceWith(academy, user, name === 'review-words' ? 'words' : name === 'review-sort' ? 'sort' : 'moment', expect.any(AbortSignal)); expect(d.fetch).toHaveBeenCalledTimes(1); expect(r.headers.get('Cache-Control')).toBe('no-store'); });
  test('a visitor is refused before anything is read', async () => { for (const token of ['', 'bad']) { const d = good(name); expect(await send(create(d), body(), { token })).toMatchObject({ status: 401, body: { code: 'SIGN_IN' } }); untouched(d); } });
  test('off by default, also with the live app’s key; without confirmation it says SETUP and sends nothing', async () => {
    const off = good(name, { env: { GROQ_API_KEY: 'k' } }); expect(await send(create(off), body())).toMatchObject({ status: 503, body: { code: 'OFF' } }); untouched(off);
    const setup = good(name, { env: { ...ENV, CLOUDFLARE_ZDR_CONFIRMED: '', GROQ_API_KEY: 'k' } }); expect(await send(create(setup), body())).toMatchObject({ status: 503, body: { code: 'SETUP' } }); untouched(setup);
  });
  test('somebody who does not coach in this academy is refused before anything is counted', async () => { const d = good(name, { coach: async () => null }); expect(await send(create(d), body())).toMatchObject({ status: 403, body: { code: 'NOT_YOURS' } }); untouched(d); });
  test('a coach of another academy, or over the day’s limit: nothing is sent', async () => { for (const [said, code] of [['not-yours', 'NOT_YOURS'], ['limit', 'LIMIT']] as const) { const d = good(name, { reserve: async () => said }); expect((await send(create(d), body())).body).toEqual({ code }); expect(d.fetch).not.toHaveBeenCalled(); } });
  test('when our own check fails, nothing is sent', async () => { const d = good(name, { reserve: async () => { throw new Error('gone'); } }); expect(await send(create(d), body())).toMatchObject({ status: 502, body: { code: 'UNAVAILABLE' } }); expect(d.fetch).not.toHaveBeenCalled(); });
  test('full is BUSY, a fault is PROVIDER, and neither repeats a word', async () => { for (const [status, code] of [[429, 'BUSY'], [500, 'PROVIDER']] as const) { const r = await send(create(good(name, { fetch: (async () => new Response(`error about ${WORDS}`, { status })) as typeof fetch })), body()); expect(r.body).toEqual({ code }); expect(r.status).toBe(ERRORS[code]); } });
  test('the browser’s question before the call is answered, also switched off, for the preview and the live address (QA-DEF-15046)', async () => {
    const d = deps({ env: {}, fetch: vi.fn() as unknown as typeof fetch }), handler = create(d);
    for (const Origin of ['https://parent-plus-varcel-git-v66-development-appsworld2027.vercel.app', 'https://parent-plus-varcel.vercel.app']) {
      const ask = await handler(new Request('https://f.test/x', { method: 'OPTIONS', headers: { Origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'apikey,authorization,content-type,x-client-info' } }));
      expect(ask.status).toBe(200); expect(ask.headers.get('Access-Control-Allow-Origin')).toBe('*'); expect(ask.headers.get('Access-Control-Allow-Methods')).toContain('POST');
      expect(ask.headers.get('Access-Control-Allow-Headers')!.split(',').sort()).toEqual(['apikey', 'authorization', 'content-type', 'x-client-info']);
      const off = await handler(new Request('https://f.test/x', { method: 'POST', headers: { Origin, Authorization: 'Bearer good' }, body: 'x' })); expect([off.status, await off.json(), off.headers.get('Access-Control-Allow-Origin')]).toEqual([503, { code: 'OFF' }, '*']);
    }
    untouched(d); expect(d.coach).not.toHaveBeenCalled();
  });
  test('another method, another kind of body', async () => { expect((await send(create(good(name)), null, { method: 'GET' })).body).toEqual({ code: 'METHOD' }); expect((await send(create(good(name)), null, { method: 'OPTIONS' })).status).toBe(200); for (const b of ['words', '[]', 'null', '{}']) { const d = good(name); expect((await send(create(d), b)).body).toEqual({ code: 'INVALID' }); untouched(d); } });
  test('an academy that is no id', async () => { const d = good(name), b = name === 'review-words' ? wordsForm({ academy: 'x' }) : name === 'review-sort' ? sortBody({ academy: 'x' }) : momentForm({ academy: 'x' }); expect((await send(create(d), b)).body).toEqual({ code: 'INVALID' }); untouched(d); });
  test('it answers in time, whoever is slow', async () => {
    vi.useFakeTimers(); const never = () => new Promise<never>(() => undefined), ms = SERVER_MS[name === 'review-words' ? 'words' : name === 'review-sort' ? 'sort' : 'moment'];
    for (const slow of [{ verifyUser: never }, { coach: never }, { reserve: never }, { fetch: never as unknown as typeof fetch }]) { let r: { body: { code: string } } | null = null; void send(create(good(name, slow)), body()).then(x => { r = x; }); await vi.advanceTimersByTimeAsync(ms + 50); expect(r, Object.keys(slow)[0]).not.toBeNull(); expect(['BUSY', 'PROVIDER', 'UNAVAILABLE']).toContain(r!.body.code); }
  });
});

describe('review-words', () => {
  const post = (over: object = {}, d = good('review-words')) => send(createReviewWords(d), wordsForm(over)).then(r => ({ ...r, d }));
  test('the words with the second each part starts', async () => { const segments = [{ start: 0, text: 'Good class.', no_speech_prob: 0, avg_logprob: -0.1, compression_ratio: 1 }], both = good('review-words', { env: { ...ENV, GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' }, fetch: vi.fn(async () => new Response(JSON.stringify({ success: true, segments, result: { segments } }))) as unknown as typeof fetch });
    expect((await post({}, both)).body).toEqual({ text: 'Good class.', parts: [{ at: 0, text: 'Good class.' }] }); expect(both.reserve).toHaveBeenCalledTimes(1); });
  test('with one service there is no second listener: the words come, all of them unsure', async () => { expect((await post()).body).toEqual({ text: 'Good class.', parts: [{ at: 0, text: 'Good class.', unsure: ['Good', 'class'] }] }); });
  test('over 5 MB, or over the longest time', async () => { const big = new Uint8Array(LIMITS.audioBytes + 1); big.set(webm({ seconds: 5 })); const a = await post({ audio: blob(big) }); expect([a.status, a.body.code]).toEqual([413, 'TOO_LARGE']); const b = await post({ audio: blob(webm({ seconds: 400 })) }); expect([b.status, b.body.code]).toEqual([413, 'TOO_LONG']); untouched(a.d); untouched(b.d); });
  test('a video is refused, whatever it is called', async () => { for (const v of [webm({ seconds: 5, video: true }), mp4(['vide', 'soun'], 5), jpeg(9, 9)]) { const r = await post({ audio: blob(v, 'audio/mp4') }); expect(r.body).toEqual({ code: 'NOT_SOUND' }); untouched(r.d); } });
  test('silence costs nothing and says so; so does a recording in which the service heard nobody', async () => { const s = await post({ audio: blob(wav(4, 0), 'audio/wav') }); expect([s.status, s.body.code]).toEqual([422, 'NO_WORDS']); untouched(s.d); for (const t of ['', 'Thank you for watching!']) expect((await post({}, deps({ fetch: heard(t) as unknown as typeof fetch }))).body).toEqual({ code: 'NO_WORDS' }); });
  test('the sound of a video needs what its pictures need', async () => {
    const moment = (visible: string[], none = false) => ({ moment: JSON.stringify({ visible, none }) });
    expect((await post(moment([]))).body).toEqual({ code: 'WHO' }); expect((await post(moment([], true))).status).toBe(200); const no = await post(moment([mira]), good('review-words', { coach: vi.fn(async () => new Set([rehan])) })); expect([no.status, no.body.code]).toEqual([403, 'NO_AGREEMENT']); expect(no.d.coach).toHaveBeenCalledWith(academy, 'good', expect.any(AbortSignal)); untouched(no.d); expect((await post({ moment: '{"visible":"all"}' })).body).toEqual({ code: 'INVALID' });
  });
  test('no language is sent on, whatever the phone says', async () => { const r = await post({ language: 'hi' }); expect(r.status).toBe(200); expect(JSON.parse(String(vi.mocked(r.d.fetch!).mock.calls[0][1]!.body))).not.toHaveProperty('language'); });
  test('asking a second time, for Hindi in Urdu letters, counts as well; over the limit the first answer stays', async () => {
    const urdu = async (_u: unknown, i?: RequestInit) => heard(String(i!.body).includes('"language"') ? 'आज अच्छा था' : 'آج اچھا تھا')(), two = good('review-words', { fetch: vi.fn(urdu) as unknown as typeof fetch }); expect((await post({}, two)).body.text).toBe('आज अच्छा था'); expect(two.reserve).toHaveBeenCalledTimes(2);
    let n = 0; const one = good('review-words', { fetch: vi.fn(urdu) as unknown as typeof fetch, reserve: vi.fn(async () => (n++ ? 'limit' as const : 'ok' as const)) }); expect((await post({}, one)).body.text).toBe('آج اچھا تھا'); expect(one.fetch).toHaveBeenCalledTimes(1);
  });
});

describe('review-sort', () => {
  test('the lines, with names; what went out has none', async () => { const d = good('review-sort'), r = await send(createReviewSort(d), sortBody()); expect(r.body.lines).toMatchObject([{ student: mira, text: 'Brave on the beam', quote: 'Mira was brave on the beam.' }]); expect(r.body.rest).toMatchObject([{ quote: 'Marigold corner was loud.' }]); expect(String(vi.mocked(d.fetch!).mock.calls[0][1]!.body)).not.toMatch(/mira|shah|rehan/i); });
  test('nothing to send: answered without a service and without counting', async () => { const d = good('review-sort'), r = await send(createReviewSort(d), sortBody({ words: 'Mira was crying.' })); expect(r.body.lines).toMatchObject([{ safety: 'distress', student: null, ask: [mira] }]); untouched(d); });
  test('the names to hide are the academy’s own, read on the server: an invited coach’s phone does not know the children of other classes', async () => {
    const d = good('review-sort'), r = await send(createReviewSort(d), sortBody({ words: 'i think zoya liked it. मीरा ने अच्छा किया. ज़ोया को मज़ा आया', children: [children[0]] })); const sent = String(vi.mocked(d.fetch!).mock.calls[0][1]!.body);
    expect(d.names).toHaveBeenCalledExactlyOnceWith(academy, expect.any(AbortSignal)); expect(sent).not.toMatch(/zoya|ज़ोया|मीरा/i); expect(sent).toContain('Child A ने अच्छा किया'); expect(JSON.stringify(r.body)).not.toMatch(/shaikh|rehan|khan/i);
  });
  test('generated: the body that leaves holds no listed name, by spelling, sound, script, place or ending', async () => {
    const list = [['Asha Pillai', 'asha', 'aasha', 'आशा'], ['Deeya Rao', 'diya', 'deeya', 'दिया'], ['Will Roy', 'will', 'roy'], ['May Shah', 'may', 'shah', 'शाह'], ['आशा नायर', 'asha', 'nayar'], ['Khushee Verma', 'khushi', 'खुशी', 'वर्मा']];
    for (const [name, ...forms] of list) for (const form of forms) for (const end of /[a-z]/.test(form) ? ['', 'ko', 'ne', '’s'] : ['', 'ने', 'को']) for (const place of ['@ bravely climbed', 'well done @', 'Everyone clapped for one @.', 'usne ball @']) {
      const d = good('review-sort', { names: async () => [{ id: uuid(50), names: [name] }] }), word = form + end; await send(createReviewSort(d), sortBody({ words: `Good class. ${place.replace('@', word)}`, children: [{ id: uuid(50), names: [name] }], activities: [{ key: 'a', name: `${word} relay` }], skills: [`${word} jump`] }));
      const user = JSON.parse(String(vi.mocked(d.fetch!).mock.calls[0][1]!.body)).messages[1].content as string; expect(new RegExp(`(?<![\\p{L}\\p{M}])${form}`, 'iu').test(user.replace(/Child [A-Z]+/g, '·')), `${name}: ${place} ${word}: ${user}`).toBe(false);
    }
  });
  test('without the academy’s list nothing is sent and nothing is counted', async () => { const d = good('review-sort', { names: async () => { throw new Error('gone'); } }); expect((await send(createReviewSort(d), sortBody())).body).toEqual({ code: 'UNAVAILABLE' }); untouched(d); });
  test('an answer without lines is no answer', async () => { expect((await send(createReviewSort(deps({ fetch: service({ hello: 1 }) as unknown as typeof fetch })), sortBody())).body).toEqual({ code: 'PROVIDER' }); });
  test.each([['no words', { words: ' ' }], ['too many words', { words: 'a'.repeat(LIMITS.words + 1) }], ['another way', { way: 'sung' }], ['a child without a name', { children: [{ id: mira, names: [] }] }], ['a child without an id', { children: [{ id: 'x', names: ['Mira'] }] }], ['the same child twice', { children: [children[0], children[0]] }], ['a class of 81', { children: Array.from({ length: 81 }, (_, i) => ({ id: uuid(100 + i), names: ['Test'] })) }], ['skills that are no list', { skills: 'Balance' }], ['a very long skill', { skills: ['a'.repeat(81)] }], ['an activity without a key', { activities: [{ name: 'Beam' }] }], ['others that are numbers', { others: [1] }]])('refuses %s', async (_w, over) => { const d = good('review-sort'); expect((await send(createReviewSort(d), sortBody(over))).body).toEqual({ code: 'INVALID' }); untouched(d); });
  test('whatever the length, the app waits 15 seconds and the server is done before (6.4)', () => { expect(SERVER_MS.sort).toBeLessThan(15_000); for (const n of [1, 300, 301, 6000]) expect(sortWaitMs('a'.repeat(n))).toBe(15_000); expect(Object.keys(APP_WAITS_MS)).toEqual(['words', 'sort', 'moment']); });
  describe('a long note', () => {
    const both = { ...ENV, GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' }, long = Array.from({ length: 34 }, (_, i) => `We played round number ${'abcdefghijklmnopqrstuvwxyzabcdefgh'[i]}${i} with the soft ball today.`), note = long.join(' ');
    type Call = { host: string; words: string; tokens: number }; const read = (u: unknown, i?: RequestInit): Call => { const b = JSON.parse(String(i!.body)); return { host: new URL(String(u)).host, words: JSON.parse(b.messages[1].content).words, tokens: b.max_completion_tokens }; };
    const answers = (c: Call) => service({ lines: c.words.split('\n').map(quote => ({ section: 'class', child: null, text: `Played ${quote.split(' ')[4].slice(0, 1)} round`, quote, activity: null, worked: null, skills: [], theme: null })), ideas: [] })();
    test('goes out in two parts, side by side, cut at sentence ends, counted once; both begin at Groq', async () => {
      const calls: Call[] = []; let open = 0, most = 0; const d = good('review-sort', { env: both, fetch: (async (u: unknown, i?: RequestInit) => { const c = read(u, i); calls.push(c); most = Math.max(most, ++open); await new Promise(ok => setTimeout(ok, 5)); open--; return answers(c); }) as unknown as typeof fetch }), r = await send(createReviewSort(d), sortBody({ words: note }));
      expect(r.status).toBe(200); expect(calls).toHaveLength(2); expect(most).toBe(2); expect(d.reserve).toHaveBeenCalledTimes(1); expect(calls.map(c => c.host)).toEqual(['api.groq.com', 'api.groq.com']); expect(calls.map(c => c.words).join('\n').split('\n')).toEqual(long); for (const c of calls) { expect(c.words.length).toBeLessThanOrEqual(1200); expect(c.tokens).toBeLessThanOrEqual(3600); }
      const at = (r.body.lines as { from: number }[]).map(l => l.from); expect(at).toEqual([...at].sort((a, b) => a - b));
    });
    test('a part that fails comes back as it was said, the others stand', async () => {
      const d = good('review-sort', { env: both, fetch: (async (u: unknown, i?: RequestInit) => { const c = read(u, i); return c.words.includes('number a0') ? new Response('{}', { status: 500 }) : answers(c); }) as unknown as typeof fetch }), r = await send(createReviewSort(d), sortBody({ words: note }));
      expect(r.status).toBe(200); expect(r.body.lines.length).toBeGreaterThan(5); expect(r.body.rest[0]).toMatchObject({ quote: long[0], from: 0 }); expect(r.body.rest.some((x: { quote: string }) => x.quote === long[33])).toBe(false);
    });
    test('a part that is too slow comes back as said, within the time', async () => {
      vi.useFakeTimers(); let r: { status: number; body: { lines: unknown[]; rest: { quote: string }[] } } | null = null;
      void send(createReviewSort(good('review-sort', { env: both, fetch: ((u: unknown, i?: RequestInit) => { const c = read(u, i); return c.words.includes('number a0') ? new Promise<never>(() => undefined) : Promise.resolve(answers(c)); }) as unknown as typeof fetch })), sortBody({ words: note })).then(x => { r = x as never; });
      await vi.advanceTimersByTimeAsync(SERVER_MS.sort); expect(r!.status).toBe(200); expect(r!.body.lines.length).toBeGreaterThan(5); expect(r!.body.rest[0].quote).toBe(long[0]); vi.useRealTimers();
    });
    test('when every part fails it is no answer', async () => { const r = await send(createReviewSort(good('review-sort', { env: both, fetch: (async () => new Response('{}', { status: 429 })) as unknown as typeof fetch })), sortBody({ words: note })); expect(r.body).toEqual({ code: 'BUSY' }); });
    test('a very long one: what does not fit into two parts comes back as said', async () => { const all = Array.from({ length: 100 }, (_, i) => `Round ${i} was played with the soft ball by everyone.`), calls: Call[] = []; const r = await send(createReviewSort(good('review-sort', { env: both, fetch: (async (u: unknown, i?: RequestInit) => { const c = read(u, i); calls.push(c); return service({ lines: [], ideas: [] })(); }) as unknown as typeof fetch })), sortBody({ words: all.join(' ') })); expect(calls).toHaveLength(2); for (const c of calls) expect(c.words.length).toBeLessThanOrEqual(1200); expect(r.body.rest.map((x: { quote: string }) => x.quote)).toEqual(all); });
  });
});

describe('moment-notes', () => {
  const post = (over: object = {}, picture?: Blob[], d = good('moment-notes')) => send(createMomentNotes(d), momentForm(over, picture)).then(r => ({ ...r, d }));
  test('notes with names; what went out has no name and no place', async () => { const r = await post(); expect(r.body.story).toEqual([{ at: 3, text: 'Mira steps on the beam' }]); const sent = JSON.parse(String(vi.mocked(r.d.fetch!).mock.calls[0][1]!.body)); expect(JSON.stringify(sent)).not.toMatch(/mira|shah/i); const urls = sent.messages[1].content.slice(1).map((c: { image_url: { url: string } }) => c.image_url.url); expect(urls).toHaveLength(3); for (const u of urls) expect(atob(u.split(',')[1])).not.toContain('GPS'); });
  test('children of other classes are hidden here as well, and without the list nothing is sent', async () => { const r = await post({ said: 'zoya come here. Arms out.' }); expect(String(vi.mocked(r.d.fetch!).mock.calls[0][1]!.body)).not.toMatch(/zoya/i); const no = await post({}, undefined, good('moment-notes', { names: async () => { throw new Error('gone'); } })); expect(no.body).toEqual({ code: 'UNAVAILABLE' }); untouched(no.d); });
  test('nobody said who can be seen; a child who is not in the class', async () => { const a = await post({ visible: [] }); expect([a.status, a.body.code]).toEqual([422, 'WHO']); untouched(a.d); expect((await post({ visible: [uuid(9)] })).body).toEqual({ code: 'INVALID' }); expect((await post({ none: true })).body).toEqual({ code: 'INVALID' }); });
  test('every child who can be seen needs the parents’ agreement; the server asks the database, not the app', async () => { const r = await post({ visible: [mira, rehan], agreed: true }, undefined, good('moment-notes', { coach: vi.fn(async () => new Set([rehan])) })); expect(r.body).toEqual({ code: 'NO_AGREEMENT' }); expect(r.d.coach).toHaveBeenCalledWith(academy, 'good', expect.any(AbortSignal)); untouched(r.d); });
  test('no child in it: no agreement is needed', async () => { expect((await post({ visible: [], none: true }, undefined, good('moment-notes', { coach: async () => new Set(), fetch: service({ ...note, happened: [{ at: 1, text: 'The mats are ready' }] }) as unknown as typeof fetch }))).status).toBe(200); });
  test.each([['four pictures', [...stills, stills[0]], [1, 2, 3, 4], 'TOO_LARGE'], ['none', [], [], 'INVALID'], ['a picture without its second', stills, [1, 2], 'INVALID'], ['a video', [blob(mp4(['vide'], 3), 'image/jpeg')], [1], 'NOT_PICTURE'], ['a sound', [blob(wav(1, 0.1), 'image/jpeg')], [1], 'NOT_PICTURE'], ['a large picture', [blob(jpeg(1920, 1080), 'image/jpeg')], [1], 'NOT_PICTURE'], ['a heavy picture', [blob(new Uint8Array(LIMITS.pictureBytes + 1), 'image/jpeg')], [1], 'TOO_LARGE']])('refuses %s', async (_w, pictures, at, code) => { const r = await post({ at }, pictures); expect(r.body).toEqual({ code }); untouched(r.d); });
  test('a sound or a video beside the pictures is refused', async () => { const d = good('moment-notes'), f = momentForm(); f.append('audio', blob(wav(1, 0.1))); expect((await send(createMomentNotes(d), f)).body).toEqual({ code: 'INVALID' }); untouched(d); });
  test('notes nobody can use are no answer', async () => { expect((await post({}, undefined, deps({ fetch: service({ title: 'x', happened: [], points: [] }) as unknown as typeof fetch }))).body).toEqual({ code: 'PROVIDER' }); });
});

test('what the database says about the limit', () => { expect([reserved(true, ''), reserved(false, 'P0409'), reserved(false, '42501')]).toEqual(['ok', 'limit', 'not-yours']); for (const c of ['PGRST202', '', 'P0002']) expect(() => reserved(false, c)).toThrow(); });
test('what the database says about agreements: only a plain yes counts, a refusal is a refusal, anything else sends nothing', () => {
  expect(agreements(true, '', [{ student_id: mira, ai_notes: true }, { student_id: rehan, ai_notes: false }, { student_id: uuid(9) }, null])).toEqual(new Set([mira])); expect(agreements(false, '42501', null)).toBeNull(); expect(() => agreements(false, 'PGRST202', null)).toThrow(); expect(() => agreements(true, '', 'yes')).toThrow();
});
test('what the database says about names: a list, or nothing is sent', () => { expect(childNames(true, [{ id: mira, names: ['Mira', 5, ''] }, { id: rehan, names: [] }, null, { id: 3, names: ['x'] }])).toEqual([{ id: mira, names: ['Mira'] }]); expect(childNames(true, [])).toEqual([]); for (const [ok, rows] of [[false, []], [true, null], [true, {}]] as const) expect(() => childNames(ok, rows)).toThrow(); });
test('no function writes to a log or to a store, and the live functions are not touched by them', () => {
  const files = ['_shared/review', ...Object.values(REVIEW_FUNCTIONS)].flatMap(d => readdirSync(`supabase/functions/${d}`).map(f => `supabase/functions/${d}/${f}`)); expect(files.length).toBeGreaterThan(12);
  for (const f of files) { const code = readFileSync(f, 'utf8'); expect(code, f).not.toMatch(/console\.|storage\/v1|Deno\.(?:open|write)|createClient|localStorage/); for (const [, from] of code.matchAll(/from '([^']+)'/g)) expect(from.endsWith('.ts') && (from.startsWith('./') || from.startsWith('../_shared/review/') || from === '../../voice-draft/splitByChild.ts'), `${f}: ${from}`).toBe(true); }
});
