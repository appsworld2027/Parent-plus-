// The app reads the newest published course once, keeps it on the phone, and falls back to the shipped pack when offline, on failure or when the copy is not fit.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPackCache, createPublished, PACK_LOADERS, parseCourse, type CoachTypeEntry, type ExpertisePack, type PublishedReader } from '../../src/curriculum';
import { courseReader, courseStore } from '../../src/curriculum/coursesService';
import { drawing } from '../../src/curriculum/packs/drawing';
import { football } from '../../src/curriculum/packs/football';
import { general } from '../../src/curriculum/packs/general';

const newer = (p: ExpertisePack, by = 1, change: (x: ExpertisePack) => void = () => {}) => { const x = structuredClone(p) as ExpertisePack; x.version += by; x.copy.roadmapTitle = `Version ${x.version}`; change(x); return x; };
const phone = (start: Record<string, string> = {}) => { const m = new Map(Object.entries(start)); return { m, get: async (k: string) => m.get(k) ?? null, set: async (k: string, v: string) => { m.set(k, v); } }; };
const library = (contents: Record<string, unknown>) => ({
  newestVersion: vi.fn(async (id: string) => (contents[id] as { version: number } | undefined)?.version ?? null), read: vi.fn(async (id: string) => structuredClone(contents[id])),
}) satisfies PublishedReader;
const offline: PublishedReader = { newestVersion: async () => { throw new Error('offline'); }, read: async () => { throw new Error('offline'); } };
const app = (reader: PublishedReader, store = phone(), waitMs = 200, loaders = PACK_LOADERS) => createPackCache(loaders, { published: createPublished(reader, store, { waitMs }) });
const KEY = 'parentplus.course.v1.course.drawing';
afterEach(() => vi.unstubAllGlobals());

describe('reading the published course', () => {
  it('uses a newer copy, asks once however many screens want it, and keeps it for the next opening without a connection', async () => {
    const reader = library({ 'course:drawing': newer(drawing) }), store = phone(), cache = app(reader, store);
    const packs = await Promise.all([cache.load('drawing'), cache.load('drawing'), cache.load('drawing')]); await cache.load('drawing');
    for (const p of packs) expect(p.copy.roadmapTitle).toBe(`Version ${drawing.version + 1}`);
    expect(reader.newestVersion).toHaveBeenCalledTimes(1); expect(reader.read).toHaveBeenCalledTimes(1); expect(cache.peek('drawing')!.version).toBe(drawing.version + 1);
    expect((await app(offline, store).load('drawing')).version).toBe(drawing.version + 1);
  });
  it('does not download what it already has', async () => {
    const reader = library({ 'course:drawing': drawing }); expect((await app(reader).load('drawing')).version).toBe(drawing.version); expect(reader.read).not.toHaveBeenCalled();
    const store = phone({ [KEY]: JSON.stringify(newer(drawing, 3)) }), again = library({ 'course:drawing': newer(drawing, 3) }); expect((await app(again, store).load('drawing')).version).toBe(drawing.version + 3); expect(again.read).not.toHaveBeenCalled();
  });
  it('the shipped pack wins when it is newer than the kept or the published copy (after an app update)', async () => {
    const old = { ...structuredClone(football), version: football.version - 1 };
    expect((await app(library({ 'course:football': old }), phone({ 'parentplus.course.v1.course.football': JSON.stringify(old) })).load('football')).version).toBe(football.version);
  });
  it('offline, slow, broken storage and nonsense all give the shipped pack', async () => {
    expect((await app(offline).loadResult('drawing'))).toMatchObject({ fellBack: null, pack: { version: drawing.version } });
    expect((await app(library({}), phone({ [KEY]: '{not json' })).load('drawing')).version).toBe(drawing.version);
    const blocked = { get: async () => { throw new Error('blocked'); }, set: async () => { throw new Error('full'); } };
    expect((await app(library({ 'course:drawing': newer(drawing) }), blocked as never).load('drawing')).version).toBe(drawing.version + 1); // still used this time
  });
  it('an answer that comes too late is kept for the next opening, so one visit never mixes two versions', async () => {
    let answer!: (v: number) => void; const store = phone(), slow: PublishedReader = { newestVersion: () => new Promise(done => { answer = done; }), read: async () => newer(drawing) };
    const cache = app(slow, store, 10); expect((await cache.load('drawing')).version).toBe(drawing.version);
    answer(drawing.version + 1); await vi.waitFor(() => expect(store.m.has(KEY)).toBe(true));
    expect((await cache.load('drawing')).version).toBe(drawing.version); expect((await app(offline, store).load('drawing')).version).toBe(drawing.version + 1);
  });
  it('a course only the library has is used, and until then the coach sees the general course', async () => {
    // Drawing without its shipped file stands in for a subject whose course is not in this version of the app.
    const { drawing: _, ...without } = PACK_LOADERS; const cache = app(library({ 'course:drawing': drawing }), phone(), 200, without as never);
    expect((await cache.loadResult('drawing'))).toMatchObject({ fellBack: null, pack: { code: 'drawing' } });
    expect((await app(offline, phone(), 200, without as never).loadResult('drawing'))).toMatchObject({ fellBack: 'unknown', pack: { code: 'general' } });
  });
  it('a held course reaches its coach only as the copy a named person published; a held copy never does', async () => {
    const store = phone(), held = { held: (c: string) => (c === 'football' ? 'Not read yet.' : undefined) }, at = (reader: PublishedReader, s = store) => createPackCache(PACK_LOADERS, { ...held, published: createPublished(reader, s, { waitMs: 200 }) }).loadResult('football');
    expect(await at(offline)).toMatchObject({ fellBack: 'held', pack: { code: 'general' } }); expect(await at(library({ 'course:football': { ...football, held: 'Not read yet.' } }))).toMatchObject({ fellBack: 'held', pack: { code: 'general' } }); expect(store.m.size).toBe(0);
    expect(await at(library({ 'course:football': football }))).toMatchObject({ fellBack: null, pack: { code: 'football', version: football.version } }); expect(await at(offline)).toMatchObject({ fellBack: null, pack: { code: 'football' } });
  });
  it('the general course can be published too', async () => { expect((await app(library({ 'course:general': newer(general) })).load('general')).version).toBe(general.version + 1); });
  it('connecting later checks courses that were already open', async () => {
    const cache = createPackCache(); expect((await cache.load('drawing')).version).toBe(drawing.version);
    cache.connect(createPublished(library({ 'course:drawing': newer(drawing) }), phone())); expect((await cache.load('drawing')).version).toBe(drawing.version + 1);
  });
});

describe('the same guards run on what the database sends', () => {
  it.each<[string, (p: ExpertisePack) => void]>([
    ['nobody watches', p => { p.activities[0].supervised = false; }], ['heading for small children', p => { p.activities[0].steps = ['Coach shows heading.']; p.activities[0].ageBands = ['3-5']; }],
    ['a promise', p => { p.faqDefaults.learn = 'Guaranteed results'; }], ['a wrong tag', p => { p.activities[0].tags = { stages: [44 as never] }; }], ['too little', p => { p.activities = []; }],
    ['another subject', p => { p.code = 'dance'; }], ['rubbish', p => { (p as any).sessionTemplates = 'x'; }],
  ])('refuses %s: the shipped pack stays and nothing is kept', async (_, change) => {
    const store = phone(); expect((await app(library({ 'course:football': newer(football, 1, change) }), store).load('football'))).toMatchObject({ code: 'football', version: football.version }); expect(store.m.size).toBe(0);
  });
  it('movement stays movement, whatever the copy says', () => { expect(parseCourse('football', { ...newer(football), physical: false })!.physical).toBe(true); });
  it('a copy the phone kept is checked again', async () => {
    const bad = newer(football, 5, p => { p.activities[0].supervised = false; }); expect((await app(offline, phone({ 'parentplus.course.v1.course.football': JSON.stringify(bad) })).load('football')).version).toBe(football.version);
  });
  it('never throws', () => { for (const x of [null, 1, 'a', [], {}, { code: 'drawing' }, { code: 'drawing', version: 9 }]) expect(parseCourse('drawing', x)).toBeNull(); });
});

describe('coach types', () => {
  const entry: CoachTypeEntry = { coachType: 'home_tutor', version: 1, label: 'Home tutor', nextActions: [{ id: 'ht-plan', title: 'Plan the next class', text: 'Pick one small idea.' }], tips: [], growthIdeas: [], emptyStates: [] };
  it('read the library the same way, and keep the shipped words otherwise', async () => {
    expect((await app(library({ 'coach:home_tutor': { ...entry, version: 2, label: 'Tutor at home' } })).coachType(entry)).label).toBe('Tutor at home');
    expect(await app(library({ 'coach:home_tutor': { ...entry, version: 2, nextActions: [] } })).coachType(entry)).toEqual(entry); expect(await app(offline).coachType(entry)).toEqual(entry); expect(await createPackCache().coachType(entry)).toEqual(entry);
  });
});

describe('the database reader and the store', () => {
  it('ask for published copies of one course, newest first, and pass an error on', async () => {
    const calls: unknown[] = []; let answer: { data: unknown; error: unknown } = { data: { version: 4 }, error: null };
    const q: any = { eq: (...a: unknown[]) => { calls.push(['eq', ...a]); return q; }, order: (...a: unknown[]) => { calls.push(['order', ...a]); return q; }, limit: (n: number) => { calls.push(['limit', n]); return q; }, maybeSingle: async () => answer };
    const reader = courseReader({ from: t => ({ select: c => { calls.push([t, c]); return q; } }) });
    expect(await reader.newestVersion('course:drawing')).toBe(4); expect(calls).toEqual([['library_course_release', 'version'], ['eq', 'course_id', 'course:drawing'], ['order', 'version', { ascending: false }], ['limit', 1]]);
    answer = { data: { content: { a: 1 } }, error: null }; expect(await reader.read('course:drawing', 4)).toEqual({ a: 1 });
    answer = { data: null, error: null }; expect(await reader.newestVersion('x')).toBeNull(); answer = { data: null, error: new Error('no') }; await expect(reader.newestVersion('x')).rejects.toThrow('no');
  });
  it('a browser keeps courses beyond the visit; a phone uses its own store', async () => {
    const own = new Map<string, string>(), fallback = { getItem: async (k: string) => own.get(k) ?? null, setItem: async (k: string, v: string) => { own.set(k, v); } }, web = new Map<string, string>();
    vi.stubGlobal('localStorage', undefined); await courseStore(fallback).set('a', '1'); expect(own.get('a')).toBe('1'); expect(await courseStore(fallback).get('a')).toBe('1');
    vi.stubGlobal('localStorage', { getItem: (k: string) => web.get(k) ?? null, setItem: (k: string, v: string) => { web.set(k, v); } }); await courseStore(fallback).set('b', '2'); expect(web.get('b')).toBe('2'); expect(own.has('b')).toBe(false);
  });
});
