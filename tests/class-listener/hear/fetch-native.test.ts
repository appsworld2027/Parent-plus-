// Shruti's engine and model come from the makers by hash (scripts/listener/fetch-native.mjs). Here from a pretended maker; no real file is fetched.
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FILES, FOLDER, fetchAll } from '../../../scripts/listener/fetch-native.mjs';

const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const file = (path: string, body: string, more = {}) => ({ path, url: `https://maker.test/${path}`, bytes: Buffer.byteLength(body), sha256: hash(body), ...more });
/** Answers in turn for each address; the last one again and again. */
const maker = (answers: Record<string, (string | number | Error)[]>) => { const asked: string[] = []; return { asked, get: async (url: string) => { asked.push(url); const all = answers[url.split('/').slice(3).join('/')] ?? [404], a = all.length > 1 ? all.shift()! : all[0]; if (a instanceof Error) throw a; return typeof a === 'number' ? new Response('no', { status: a }) : new Response(a); } }; };
let to = ''; const wait = async () => {};
beforeEach(() => { to = mkdtempSync(join(tmpdir(), 'native-')); }); afterEach(() => rmSync(to, { recursive: true, force: true }));
const left = () => readdirSync(to, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => e.name).sort();

describe('fetching the engine and the model', () => {
  it('puts each file in its place', async () => {
    const m = maker({ 'lib/a.a': ['engine'], 'assets/m.cact': ['model'] });
    await fetchAll({ files: [file('lib/a.a', 'engine'), file('assets/m.cact', 'model')], to, get: m.get, wait });
    expect(readFileSync(join(to, 'lib/a.a'), 'utf8')).toBe('engine'); expect(readFileSync(join(to, 'assets/m.cact'), 'utf8')).toBe('model');
  });
  it('refuses a file whose hash is wrong, says which, and leaves nothing of it behind', async () => {
    const m = maker({ 'lib/a.a': ['enginE'] });
    await expect(fetchAll({ files: [file('lib/a.a', 'engine')], to, get: m.get, wait })).rejects.toThrow(/lib\/a\.a.*not the file we know/);
    expect(left()).toEqual([]); expect(m.asked).toHaveLength(1);
  });
  it('refuses a file that is longer than it should be', async () => {
    const m = maker({ 'lib/a.a': ['engine and more'] });
    await expect(fetchAll({ files: [file('lib/a.a', 'engine')], to, get: m.get, wait })).rejects.toThrow(/not the file we know/); expect(left()).toEqual([]);
  });
  it('asks for nothing when the right file is already there', async () => {
    const m = maker({ 'lib/a.a': ['engine'] }), files = [file('lib/a.a', 'engine')];
    await fetchAll({ files, to, get: m.get, wait }); await fetchAll({ files, to, get: m.get, wait }); expect(m.asked).toHaveLength(1);
  });
  it('replaces a file on the disk that is not the right one', async () => {
    const m = maker({ 'lib/a.a': ['engine'] }), files = [file('lib/a.a', 'engine')];
    await fetchAll({ files, to, get: m.get, wait }); writeFileSync(join(to, 'lib/a.a'), 'enginX'); await fetchAll({ files, to, get: m.get, wait });
    expect(readFileSync(join(to, 'lib/a.a'), 'utf8')).toBe('engine');
  });
  it('a wrong file on the disk is gone even when the maker cannot be reached', async () => {
    const files = [file('lib/a.a', 'engine')]; await fetchAll({ files, to, get: maker({ 'lib/a.a': ['engine'] }).get, wait }); writeFileSync(join(to, 'lib/a.a'), 'enginX');
    await expect(fetchAll({ files, to, get: maker({ 'lib/a.a': [500] }).get, wait })).rejects.toThrow(/500/); expect(left()).toEqual([]);
  });
  it('tries again when the maker is busy or the line breaks, not when the file is not there', async () => {
    const busy = maker({ 'lib/a.a': [429, new Error('reset'), 'engine'] }); await fetchAll({ files: [file('lib/a.a', 'engine')], to, get: busy.get, wait }); expect(busy.asked).toHaveLength(3);
    const gone = maker({}); await expect(fetchAll({ files: [file('lib/b.a', 'x')], to, get: gone.get, wait })).rejects.toThrow(/404/); expect(gone.asked).toHaveLength(1);
  });
  it('the engine for this computer only when it is asked for', async () => {
    const m = maker({ 'lib/a.a': ['engine'], 'lib/linux.a': ['linux'] }), files = [file('lib/a.a', 'engine'), file('lib/linux.a', 'linux', { only: 'linux' })];
    await fetchAll({ files, to, get: m.get, wait }); expect(left()).toEqual(['a.a']); await fetchAll({ files, to, get: m.get, wait, linux: true }); expect(left()).toEqual(['a.a', 'linux.a']);
  });
});

describe('what is fetched', () => {
  it('every address names one fixed revision, and every file has its length and hash', () => {
    for (const f of FILES) { expect(f.url).toMatch(/^https:\/\/huggingface\.co\/[\w-]+\/[\w-]+\/resolve\/[0-9a-f]{40}\//); expect(f.sha256).toMatch(/^[0-9a-f]{64}$/); expect(f.bytes).toBeGreaterThan(0); }
    expect(FILES.find(f => f.path === 'assets/shruti.cact')).toMatchObject({ bytes: 29546527, sha256: 'b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065' });
    expect(new Set(FILES.map(f => f.path)).size).toBe(FILES.length);
  });
  it('the licence and the notice go into the app beside the model', () => { expect(FILES.filter(f => f.path.startsWith('assets/')).map(f => f.path).sort()).toEqual(['assets/shruti-LICENSE.txt', 'assets/shruti-NOTICE.txt', 'assets/shruti.cact']); });
  it('Kotlin checks the model against the same hash', () => {
    const k = readFileSync('listener/modules/hear/android/src/main/java/expo/modules/listenerhear/core/Shruti.kt', 'utf8'), m = FILES.find(f => f.path === 'assets/shruti.cact')!; expect(k).toContain(m.sha256); expect(k.replace(/_/g, '')).toContain(String(m.bytes));
  });
  it('Git ignores the folder, and no model or engine is in Git', () => {
    for (const f of FILES) execFileSync('git', ['check-ignore', '-q', join(FOLDER, f.path)]);
    expect(execFileSync('git', ['ls-files', 'listener', 'scripts/listener', 'tests/class-listener'], { encoding: 'utf8' }).split('\n').filter(f => /\.(cact|a|so|onnx|wasm)$/.test(f))).toEqual([]); expect(existsSync('listener/modules/hear/native/.gitignore')).toBe(true);
  });
  it('gives up on a host that never answers, and says so', async () => {
    const never = (_: string, o?: { signal?: AbortSignal }) => new Promise<Response>((_yes, no) => o?.signal?.addEventListener('abort', () => no(o.signal!.reason)));
    await expect(fetchAll({ files: [file('lib/a.a', 'engine')], to, get: never, wait, patience: 5 })).rejects.toThrow(/lib\/a\.a.*did not give it/);
  });
});
