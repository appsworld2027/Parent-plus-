// CONTRACT, "Privacy, as a test": nothing leaves the phone in any other way than through listener/gate/.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Summary, Transcript } from '../../../listener/core/types';
import downloads from './downloads.json';
import { borrowed, filesIn, importsOf, look, SPOKEN, type Download } from './scan';
import { fakeRecorder, json, NAMES, REQUEST, wav, world } from './support';

const GATE = 'listener/gate/', all = filesIn('listener'), outside = all.filter(f => !f.startsWith(GATE)), list = downloads as Download[];
/** Run while the app is built, on the building computer; not part of the app. */
const BUILDS = /^listener\/(?:metro\.config\.js|plugins\/)/;

describe('the source of the app', () => {
  it('no file outside the gate names a way to a network or a web address', () => { expect(outside).toContain('listener/core/types.ts'); expect(outside.flatMap(f => look(f, readFileSync(f, 'utf8'), list))).toEqual([]); });
  it('nor does any file of the repository that it takes in, nor a package that is not on the list', () => {
    const b = borrowed(outside.filter(f => !BUILDS.test(f)), GATE); expect(b.packages).toEqual([]); expect(b.files.flatMap(f => look(f, readFileSync(f, 'utf8')))).toEqual([]);
  });
  it('a listed download is really there, only receives, and says why', () => { for (const d of list) { expect(all).toContain(d.file); expect(readFileSync(d.file, 'utf8')).toContain(d.address); expect(d.address).toMatch(/^https:/); expect(d.why.length).toBeGreaterThan(10); expect(d.file.startsWith('listener/modules/')).toBe(true); } });
  it('only the button makes a press, and only the gate uses one', () => {
    const who = (name: string) => all.filter(f => /\.tsx?$/.test(f) && !f.endsWith('gate/tap.ts') && new RegExp(`\\b${name}\\b[^;\\n]*from '[^']*tap'`).test(readFileSync(f, 'utf8')));
    expect(who('pressed')).toEqual([`${GATE}SendPiece.tsx`]); expect(who('use')).toEqual([`${GATE}gate.ts`]); expect(readFileSync(`${GATE}index.ts`, 'utf8')).not.toMatch(/pressed|\buse\b/);
    for (const f of outside) expect(readFileSync(f, 'utf8'), f).not.toMatch(/gate\/tap['"]/);
  });
  it('only the gate asks for the bytes of a cut', () => { const own = all.filter(f => /\.tsx?$/.test(f) && !f.startsWith('listener/modules/') && !f.endsWith('core/types.ts') && /\.bytes\s*\(/.test(readFileSync(f, 'utf8'))); expect(own).toEqual([`${GATE}tap.ts`]); });
  it('the gate writes no log', () => { for (const f of all.filter(x => x.startsWith(GATE))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/console\s*\./); });
});

describe('the search finds what it should', () => {
  it.each([
    ['a.ts', 'await fetch(x)'], ['a.ts', "import { fetch as f } from 'expo/fetch';"], ['a.tsx', 'new XMLHttpRequest()'], ['a.ts', 'new WebSocket(u)'], ['a.ts', "globalThis['fe' + 'tch'](u)"], ['a.ts', "const u = 'https://a.test/x';"], ['a.ts', "const u = 'https:' + '//a.test';"], ['a.ts', 'const u = `https://${h}`;'], ['a.tsx', '<Text>https://a.test</Text>'], ['a.ts', 'Linking.openURL(u)'], ['a.ts', "import { createClient } from '@supabase/supabase-js';"], ['a.ts', 'supabase.rpc(x)'], ['a.ts', "const f = self['fe' + 'tch'];"], ['a.json', '{"u":"https://a.test"}'],
    ['a.kt', 'val s = java.net.Socket(h, 1)'], ['a.kt', 'URL(u).openStream()'], ['a.kt', 'OkHttpClient()'], ['a.kt', 'val u = "https://a.test"'], ['a.swift', 'URLSession.shared.dataTask(with: u)'], ['a.swift', 'import Network'], ['a.cpp', 'int s = socket(AF_INET, 1, 0);'], ['a.cpp', 'curl_easy_init();'], ['a.xml', '<a href="https://a.test"/>'], ['a.gradle', 'maven { url "https://a.test" }'],
  ])('%s: %s', (file, code) => { expect(look(file, code).length).toBeGreaterThan(0); });
  it('a comment, a namespace and ordinary code are no fault', () => { expect(look('a.kt', '// see https://a.test\n/* a socket */ val x = 1')).toEqual([]); expect(look('a.xml', '<manifest xmlns:android="http://schemas.android.com/apk/res/android"/>')).toEqual([]); expect(look('a.ts', "const a = 'It is 5 // 2'; // fetch")).toEqual([]); });
  it('finds an import in every form, and none in a text', () => {
    const forms = ["import a from 'p1';", "import 'p2';", "import { a as b, type C } from \"p3\";", "export * from 'p4';", "const x = require('p5');", "await import('p6');", "await import(`p7`);", "import y = require('p8');", "if (1) { require ( 'p9' ) }", "require.resolve('p10');", "const t = `${require('p11')}`;", "import\n{ a }\nfrom\n'p12';"];
    expect(forms.flatMap(f => importsOf(f))).toEqual(forms.map((_, i) => `p${i + 1}`)); expect(importsOf('const t = `copied from "words", only from "skills"`; // from \'x\'')).toEqual([]);
  });
  it('a spoken word is let through only in its own place', () => {
    const [s] = SPOKEN; expect(SPOKEN).toHaveLength(1); expect(readFileSync(s.file, 'utf8').split(s.text)).toHaveLength(2);
    expect(look(s.file, `const w = '${s.text}';`)).toEqual([]); expect(look('a.ts', `const w = '${s.text}';`)).not.toEqual([]); expect(look(s.file, `const w = '${s.text}'; new WebSocket(u)`)).not.toEqual([]); expect(look(s.file, `const w = '${s.text}${s.text}';`)).not.toEqual([]);
  });
  it('a listed download may receive from its own address and no other, and never send', () => {
    const d = [{ file: 'a.kt', address: 'https://a.test/m', why: 'x' }], ok = 'URL("https://a.test/m").openStream()'; expect(look('a.kt', ok)).not.toEqual([]); expect(look('a.kt', ok, d)).toEqual([]); expect(look('b.kt', ok, d)).not.toEqual([]); expect(look('a.kt', `${ok}; URL("https://b.test")`, d)).not.toEqual([]); expect(look('a.kt', `${ok}; c.doOutput = true`, d)).not.toEqual([]);
  });
});

describe('a whole class with a summary', () => {
  const CLASS = { name: 'Little Stars', children: NAMES };
  async function wholeClass() {
    const w = world(), r = fakeRecorder(); w.answer.with = c => (c.url.endsWith('class-summary') ? json({ ok: true, engine: 'x', lines: [], dropped: [], sent: String(c.body), ms: 1, left: 19 }) : null);
    await w.gate.signIn('founder@example.test', 'right'); await w.gate.cloud();
    // As the summary does: names out first, then the gate. Three requests for an hour.
    const words = { classId: 'k1' } as Transcript, said = ['Mira did a forward roll', 'Kabir held the balance', 'Anaya smiled'], hide = (t: string) => NAMES.reduce((a, n, i) => a.replaceAll(n, `Child ${'ABC'[i]}`), t);
    const summary = async (): Promise<Partial<Summary>> => { for (const t of said) await w.gate.words({ ...REQUEST, children: NAMES.map(hide), passages: [{ n: 1, text: hide(t) }] }); return { classId: words.classId }; };
    await summary(); return { w, r };
  }
  it('sends no byte of sound: only texts leave, to three known places, and the recording was not even read', async () => {
    const { w, r } = await wholeClass(); expect(w.calls.length).toBe(6); for (const c of w.calls) { expect(typeof c.body).toBe('string'); expect(String(c.body).length).toBeLessThan(2_000); expect(String(c.body)).not.toMatch(/RIFF|UklGR|base64/); expect(new URL(c.url).pathname).toMatch(/^\/(?:auth\/v1\/token|rest\/v1\/rpc\/library_admin_check|functions\/v1\/voice-lab\/(?:options|class-summary))$/); }
    expect(r.read).toEqual({ cut: 0, bytes: 0 });
  });
  it('no name of the class is in any request, neither in the address nor in the heads nor in the body', async () => { const { w } = await wholeClass(), out = JSON.stringify(w.calls); for (const n of [...CLASS.children, CLASS.name]) expect(out.toLowerCase()).not.toContain(n.toLowerCase()); });
  it('sound put into a request for words does not get through', async () => { const { w } = await wholeClass(); w.calls.length = 0; await w.gate.words({ ...REQUEST, sound: wav(1), passages: [{ n: 1, text: 'ok', pcm: Array.from(wav(1)) }] } as never); expect(String(w.calls[0].body)).not.toMatch(/sound|pcm/); });
});
