import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const phone = vi.hoisted(() => ({ calls: [] as unknown[][], ears: new Map<string, Set<(v: any) => void>>(), gives: {} as Record<string, unknown>, info: null as string | null, reads: 0 }));
vi.mock('expo-modules-core', () => {
  const hear = new Proxy({}, { get: (_t, key: string) => key === 'addListener'
    ? (event: string, f: (v: any) => void) => { const all = phone.ears.get(event) ?? new Set(); phone.ears.set(event, all); all.add(f); return { remove: () => all.delete(f) }; }
    : async (...args: unknown[]) => { phone.calls.push([key, ...args]); const g = phone.gives[key]; if (g instanceof Error) throw g; return typeof g === 'function' ? (g as () => unknown)() : g; } });
  return { requireNativeModule: (name: string) => { expect(name).toBe('ListenerHear'); return hear; },
    requireOptionalNativeModule: (name: string) => (name === 'ListenerRecorder' ? { read: async (id: string, file: string) => { phone.reads++; expect(file).toBe('class.json'); if (phone.info === null) throw new Error('gone'); return phone.info; } } : null) };
});
import { hearing } from '../../../listener/modules/hear';
import { anchorsIn, INDIC_BYTES, OFFER, saidIn } from './emulator.mjs';

const tell = (event: string, v: unknown) => phone.ears.get(event)?.forEach(f => f(v));
const word = (text: string, from: number, score: number | null = 0.9) => ({ text, from, to: from + 0.3, score, doubtful: false });
const speech = (id: string, words: ReturnType<typeof word>[], loud?: number[]) => ({ id, from: words[0].from, to: words[words.length - 1].to, words, voice: null, ...(loud && { loud }) });
const transcript = (utterances: unknown[], engine = 'shruti', classId = 'c1') => ({ classId, engine, runsAs: 'x', stays: 'phone', from: 0, to: 60, utterances, ms: 5, gaps: [] });
const doubted = (t: { utterances: { words: { text: string; doubtful: boolean }[] }[] } | null) => t!.utterances.flatMap(u => u.words).filter(w => w.doubtful).map(w => w.text);
beforeEach(() => { phone.calls.length = 0; phone.ears.clear(); phone.gives = {}; phone.info = null; phone.reads = 0; });

describe('the face of the hearing', () => {
  it('gives each call to the phone with the same words', async () => {
    phone.gives = { run: transcript([]), transcript: null };
    await hearing.live('c1', 'android', ['Asha'], 'hinglish'); await hearing.stopLive(); await hearing.run('c1', 'shruti', 1, 2.5, ['Asha'], 'en'); await hearing.cancel(); expect(await hearing.transcript('c1', 'shruti')).toBeNull();
    expect(phone.calls).toEqual([['live', 'c1', 'android', ['Asha'], 'hinglish'], ['stopLive'], ['run', 'c1', 'shruti', 1, 2.5, ['Asha'], 'en'], ['cancel'], ['transcript', 'c1', 'shruti']]);
  });
  it('a refusal at the start of a class is the plain sentence, without what Expo puts before it', async () => {
    phone.gives.live = new Error("Call to function 'ListenerHear.live' has been rejected.\n→ Caused by: IndicConformer hears Hindi only"); await expect(hearing.live('c1', 'indic', [], 'en')).rejects.toThrow(/^IndicConformer hears Hindi only$/);
  });
  it('a download tells how far it is, of this engine only, and listens no longer than it takes', async () => {
    const parts: (number | null)[] = [], after = { id: 'android', ready: true };
    phone.gives.download = () => { tell('onDownload', { engine: 'android', part: 0.5 }); tell('onDownload', { engine: 'indic', part: 0.9 }); tell('onDownload', { engine: 'android', part: null }); return after; };
    expect(await hearing.download('android', p => parts.push(p))).toBe(after); expect(parts).toEqual([0.5, null]); expect(phone.ears.get('onDownload')!.size).toBe(0);
    phone.gives.download = new Error('no'); await expect(hearing.download('android', () => undefined)).rejects.toThrow('no'); expect(phone.ears.get('onDownload')!.size).toBe(0);
  });
});

describe('doubtful words', () => {
  const said = [speech('u1000', [word('good', 1), word('serve', 1.4, 0.5), word('Kabeer', 1.8)]), speech('u9000', [word('loud', 9), word('later', 14)], [9])];
  it('a low score, a word near a listed name and a loud second mark; the rest stays plain', async () => {
    phone.gives.run = transcript(said); const t = await hearing.run('c1', 'shruti', 0, 60, ['Kabir'], 'en');
    expect(doubted(t)).toEqual(['serve', 'Kabeer', 'loud']); expect(t.utterances.map(u => u.id)).toEqual(['u1000', 'u9000']);
  });
  it('the name itself is no doubt, and no score is no doubt', async () => { phone.gives.run = transcript([speech('u1', [word('Kabir', 1), word('jumped', 2, null)])], 'android'); expect(doubted(await hearing.run('c1', 'android', 0, 9, ['Kabir'], 'en'))).toEqual([]); });
  it('an utterance is marked alike while it is heard and when it is read again after a new start of the app', async () => {
    phone.info = JSON.stringify({ children: ['Kabir'] }); phone.gives.transcript = transcript(said, 'shruti', 'c2'); const seen: any[] = [];
    const off = hearing.onUtterance((id, engine, u, final) => seen.push([id, engine, u, final])); for (const u of said) tell('onUtterance', { classId: 'c2', engine: 'shruti', utterance: u, final: true });
    await vi.waitFor(() => expect(seen).toHaveLength(2)); const t = await hearing.transcript('c2', 'shruti');
    expect(seen.map(s => s[2])).toEqual(t!.utterances); expect(seen[0].slice(0, 2)).toEqual(['c2', 'shruti']); expect(seen[0][3]).toBe(true); expect(doubted(t)).toEqual(['serve', 'Kabeer', 'loud']); expect(phone.reads).toBe(1);
    off(); tell('onUtterance', { classId: 'c2', engine: 'shruti', utterance: said[0], final: true }); await Promise.resolve(); expect(seen).toHaveLength(2);
  });
  it('the names given at the start are used at once, without a look into the files', async () => {
    await hearing.live('c3', 'shruti', ['Kabir'], 'en'); const seen: any[] = []; hearing.onUtterance((_c, _e, u, final) => seen.push([u, final])); tell('onUtterance', { classId: 'c3', engine: 'shruti', utterance: said[0], final: false });
    expect(doubted({ utterances: [seen[0][0]] })).toEqual(['serve', 'Kabeer']); expect(seen[0][1]).toBe(false); expect(phone.reads).toBe(0);
  });
  it('a class without readable names still has its words', async () => { phone.gives.transcript = transcript(said, 'shruti', 'c4'); expect(doubted(await hearing.transcript('c4', 'shruti'))).toEqual(['serve', 'loud']); });
});

const ROOT = join(__dirname, '../../..'), HOME = join(ROOT, 'listener/modules/hear');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? (['build', '.cxx', 'ios'].includes(f.name) ? [] : files(join(dir, f.name))) : [join(dir, f.name)]));
describe('the Android part and what it brings along, read as text', () => {
  const main = join(HOME, 'android/src/main'), kotlin = files(main).filter(f => f.endsWith('.kt')).map(f => ({ f: relative(main, f), text: readFileSync(f, 'utf8') })), all = kotlin.map(k => k.text).join('\n');
  it('has every function and event that the face asks for, under the names both phones share', () => {
    const module = kotlin.find(k => k.f.endsWith('ListenerHearModule.kt'))!.text;
    expect([...module.matchAll(/AsyncFunction\("(\w+)"\)/g)].map(m => m[1]).sort()).toEqual(Object.keys(hearing).filter(k => !k.startsWith('on')).sort()); expect(module).toContain('Name("ListenerHear")'); expect(module).toContain('Events("onUtterance", "onDownload")');
    expect(JSON.parse(readFileSync(join(HOME, 'expo-module.config.json'), 'utf8'))).toEqual({ platforms: ['android', 'apple'], android: { modules: ['expo.modules.listenerhear.ListenerHearModule'] }, apple: { modules: ['ListenerHearModule'] } });
  });
  it('opens no microphone, has no way to the network and writes no log', () => {
    // The two files of IndicConformer, got after a tap, are on the one list of downloads; nothing else may name an address.
    const listed = (JSON.parse(readFileSync(join(ROOT, 'tests/class-listener/gate/downloads.json'), 'utf8')) as { file: string; address: string }[]).filter(d => d.file.startsWith('listener/modules/hear/')); expect(listed).toHaveLength(2);
    const rest = kotlin.map(k => listed.filter(d => d.file.endsWith(k.f)).reduce((t, d) => t.replace(`"${d.address}"`, '""'), k.text)).join('\n');
    expect(rest).not.toMatch(/AudioRecord\b|MediaRecorder|java\.net|okhttp|URLConnection|WebSocket|https?:\/\//); expect(all).not.toMatch(/\bLog\.|println|printStackTrace|Timber/); expect(readFileSync(join(main, 'AndroidManifest.xml'), 'utf8')).not.toContain('permission.INTERNET');
  });
  it('makes a recogniser in the on-phone way only, and gives sound to none without asking who it is', () => {
    expect(all).not.toMatch(/createSpeechRecognizer|EXTRA_PREFER_OFFLINE/); const own = kotlin.find(k => k.f.endsWith('/AndroidRecogniser.kt'))!.text;
    expect(kotlin.filter(k => /startListening/.test(k.text))).toHaveLength(1); expect(own.match(/startListening\(/g)).toHaveLength(1); const open = own.slice(own.indexOf('override fun open(')); expect(open.indexOf('Allowed.why(program())')).toBeGreaterThan(0); expect(open.indexOf('Allowed.why(program())')).toBeLessThan(open.indexOf('createPipe'));
  });
  it('calls into Shruti only with the guard around it, and refuses her another class before anything of it runs while one is recorded, live and again', () => {
    const file = (n: string) => kotlin.find(k => k.f.endsWith(`/${n}.kt`))!.text, engines = file('Engines'), hearings = file('Hearings');
    expect(all.match(/ShrutiNative\.load\(/g)).toHaveLength(1); expect(file('Shruti')).toContain('load { ShrutiNative.load('); expect(all.match(/Shruti\.open\(/g)).toHaveLength(1); expect(engines).toContain('Shruti.open(file, guard(c)::load)');
    expect(engines).toMatch(/"shruti" -> openShruti\(c\)\.let \{ stretches\([^\n]*guard\(c\)\.on\(classId\)\) \}/); expect(engines).toContain('care = care)'); expect(engines).toContain('Guard(c.noBackupFilesDir,'); expect(all.match(/ears\.hear\(/g)).toHaveLength(1);
    const run = hearings.slice(hearings.indexOf('fun run(')); expect(run.indexOf('recording.why(engine, classId)')).toBeGreaterThan(0); expect(run.indexOf('recording.why(engine, classId)')).toBeLessThan(run.indexOf('once?.set(true)'));
    const live = hearings.slice(hearings.indexOf('fun live('), hearings.indexOf('fun stopLive(')); expect(live.indexOf('recording.why(engine, classId)')).toBeGreaterThan(0); expect(live.indexOf('recording.why(engine, classId)')).toBeLessThan(live.indexOf('live.start(')); expect(hearings.match(/recording\.watched\(engine, classId, /g)).toHaveLength(2); expect(hearings.match(/\.hearer\(/g)).toHaveLength(2);
  });
  it('calls into IndicConformer only with its own guard around it', () => {
    const engines = kotlin.find(k => k.f.endsWith('/Engines.kt'))!.text; expect(all.match(/= IndicEngine\(/g)).toHaveLength(1); expect(engines).toContain('indicGuard(c).load { e = IndicEngine('); expect(engines).toContain('indicGuard(c).on(classId), Indic.RULE)'); expect(engines).toContain('of = Guarded.INDIC');
  });
  it('puts IndicConformer together in one place only, with what Android says of the memory', () => {
    const engines = kotlin.find(k => k.f.endsWith('/Engines.kt'))!.text; expect(engines.match(/IndicHere\(/g)).toHaveLength(1); expect(engines).toContain('{ memory(c) }, { indicFiles(c).here }, { one(c) })');
    expect(engines).toContain('Memory(it.availMem, it.threshold, it.lowMemory, a.isLowRamDevice)'); expect(engines).toContain('fun indic(c: Context): Able = indicHere(c).able()'); expect(engines).toContain('= indicHere(c).ready(language) {'); expect(engines).not.toContain('one(c).use()');
  });
  it('the screen Start gives the same reason for English as the engine itself', () => { const why = /l == "en"\) "([^"]+)"/.exec(kotlin.find(k => k.f.endsWith('/core/Indic.kt'))!.text)![1]!; expect(readFileSync(join(ROOT, 'listener/screens/engines.ts'), 'utf8')).toContain(`'${why}.'`); });
  it('shares its library with the coach\'s voice in turns: each call of both is in one, before the marker for a crash, and the recorder takes none', () => {
    const at = 'listener/modules', read = (f: string) => readFileSync(join(ROOT, at, f), 'utf8'), voices = read('coach-voice/android/src/main/java/expo/modules/listenercoachvoice/CoachVoices.kt'), prints = voices.slice(voices.indexOf('fun <T> prints('));
    expect(prints).toContain('Turns.SHERPA.second { broke(c).guarded(work) }'); expect(voices.match(/guarded/g)).toHaveLength(1);
    expect(prints).toContain('turn(c) { SpeakerEmbeddingExtractor(null,'); expect(prints).toContain('use { s -> turn(c) {'); expect(prints).toContain('finally { turn(c) { engine.release() } }'); expect(voices.match(/= turn\(c\) \{ SpeakerEmbeddingExtractor\(/g)).toHaveLength(1);
    const guard = kotlin.find(k => k.f.endsWith('/Guard.kt'))!.text; expect(guard).toContain('Guarded("IndicConformer", "indic", Any(), true, Turns.SHERPA)'); expect(guard).toContain('else of.turns.first { alone(what, f) }');
    const recorder = join(ROOT, at, 'recorder/android/src/main/java/expo/modules/listenerrecorder'), all = readdirSync(recorder, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.kt') && !f.endsWith('Turns.kt')); expect(all.length).toBeGreaterThan(10); for (const f of all) expect(readFileSync(join(recorder, f), 'utf8'), f).not.toMatch(/\bTurns\b/);
  });
  it('the journey on the emulator reads the words as the app keeps them, word by word (a line of run 53030747732)', () => {
    const u = JSON.parse('{"id":"u9400","from":9.4,"to":11.12,"voice":null,"loud":[],"words":[{"text":"पानी","from":9.4,"to":9.68,"score":null,"doubtful":false},{"text":"मैदान","from":10.68,"to":11,"score":null,"doubtful":false},{"text":"\\u0916\\u0921\\u093c\\u0947","from":11.08,"to":11.12,"score":null,"doubtful":false}]}');
    expect(saidIn(u)).toBe('पानी मैदान \u0916\u0921\u093c\u0947'); expect(anchorsIn(saidIn(u)).length).toBe(3); expect(anchorsIn('कुछ और')).toEqual([]);
  });
  it('the robot knows the download button of IndicConformer, and leaves that of another engine alone', () => {
    expect(OFFER.test('Get it and use it (138 MB). IndicConformer Hindi')).toBe(true); expect(OFFER.test('Get it and use it. IndicConformer Hindi')).toBe(true);
    expect(OFFER.test('Get it and use it. Android’s own recogniser')).toBe(false); expect(OFFER.test('IndicConformer Hindi. Sound stays on the phone. Free. Languages: Hindi')).toBe(false);
  });
  it('the journey on the emulator asks for the very files the app gets', () => {
    const files = kotlin.find(k => k.f.endsWith('/IndicFiles.kt'))!.text, journey = readFileSync(join(ROOT, 'tests/class-listener/hear/emulator.mjs'), 'utf8');
    const bytes = [...files.matchAll(/([\d_]+)L, "([0-9a-f]{64})"/g)]; expect(bytes).toHaveLength(2); expect(bytes.reduce((n, m) => n + Number(m[1]!.replaceAll('_', '')), 0)).toBe(INDIC_BYTES); for (const m of bytes) expect(journey).toContain(m[2]);
  });
  it('clears the places of deleted classes at once and at every start, and says when the notes of a crash could not be read', () => {
    const file = (n: string) => kotlin.find(k => k.f.endsWith(`/${n}.kt`))!.text, recorder = (n: string) => readFileSync(join(ROOT, 'listener/modules/recorder/android/src/main/java/expo/modules/listenerrecorder', n), 'utf8'), module = recorder('ListenerRecorderModule.kt');
    expect(module).toMatch(/AsyncFunction\("removeAll"\)[^\n]*store\.removeAll\(\);[^\n]*Recordings\.deleted\(context\)/); expect(module).toMatch(/AsyncFunction\("remove"\)[^\n]*store\.remove\(id\);[^\n]*Recordings\.deleted\(context\)/); expect(recorder('Recordings.kt')).toContain('onDeleted.forEach');
    expect(file('Hearings')).toContain('Recordings.onDeleted.add(Engines::forgetDeleted)'); expect(file('Engines')).toContain('fun forgetDeleted(c: Context) = listOf(guard(c), indicGuard(c)).forEach { keep(c, it) }'); expect(file('Engines')).toMatch(/\.also \{ keep\(c, it\); made2 = it \}/); expect(file('Engines')).toMatch(/\.also \{ keep\(c, it\); made = it \}/); expect(file('Engines')).toContain('note');
  });
  it('brings no service and no address into the app (CONTRACT.md, decision 14)', () => {
    const seen = new Set<string>(), walk = (f: string) => { if (seen.has(f)) return; seen.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+'(\.[^']+)'/gm)) { const at = join(dirname(f), m[1]); walk([at, `${at}.ts`, join(at, 'index.ts')].find(p => existsSync(p) && p.endsWith('.ts'))!); } };
    walk(join(HOME, 'index.ts')); const names = [...seen].map(f => relative(ROOT, f)); expect(names).toContain('admin/voice-lab/doubt/doubts.ts'); expect(names.filter(n => n.startsWith('src/'))).toEqual([]);
    for (const f of seen) expect(readFileSync(f, 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), relative(ROOT, f)).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|https?:|Deno\./);
  });
});
