// The real tabs Review and Doubtful words on a bare page, with a store that outlives a reload. For the specs review*.spec.ts and doubt*.spec.ts.
import type { Page } from '@playwright/test';
import { resolve } from 'node:path';
import { rolldown } from 'rolldown';
import type { KeptTranscript } from '../../admin/voice-lab/tab';
import type { Quality, Word } from '../../supabase/functions/_shared/voice-lab/contract';

export type Told = { transcripts?: KeptTranscript[]; chosen?: string | null; names?: string[]; quality?: Partial<Quality> | null; seconds?: number };
/** Half a second a word, unless told otherwise. */
export const heard = (id: string, engine: string, text: string, more: Partial<KeptTranscript> & { timed?: Word['timed'] } = {}): KeptTranscript => { const { timed = 'engine', ...rest } = more; return { id, engine, recording: 'r1', at: `2026-12-30T10:00:0${id.length}Z`, is: null, note: '', truth: null, corrected: null, changed: 0, live: false, marked: [],
  result: { ok: true, engine, text, pieces: [], words: text.split(' ').map((t, i) => ({ text: t, from: i / 2, to: (i + 1) / 2, timed, score: null })), ms: 5, firstMs: null, lagMs: null }, ...rest }; };
/** Runs in the browser, before the tabs: `Told` becomes a Lab. Every address the page asks for is refused, so nothing can leave. */
const STAND_IN = `
const KEY = 'room', read = () => JSON.parse(localStorage.getItem(KEY)), told = [];
const wav = s => { const n = Math.round(s * 16000), b = new DataView(new ArrayBuffer(44 + n * 2)), t = (at, x) => [...x].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  t(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(i / 8) * 3000, true); return new Uint8Array(b.buffer); };
const quality = q => ({ seconds: 20, missing: 0, tooQuiet: 0, tooLoud: 0, noise: -50, speech: -20, loudAt: [], asked: {}, on: {}, ...q });
globalThis.lab = {
  inputs: () => ({ subject: 'Gymnastics', className: '', ages: '', names: read().names ?? [], skills: [], language: 'auto' }), left: () => null, online: () => true, ask: async () => ({ ok: false, code: 'OFFLINE' }), choose() {},
  transcript: () => { const r = read(); return (r.transcripts ?? []).find(t => t.id === (r.chosen === undefined ? r.transcripts?.[0]?.id : r.chosen)) ?? null; },
  say: text => { document.getElementById('msg').textContent = text; }, changed: f => told.push(f),
  store: {
    put: async (table, row) => { if (globalThis.full) throw new Error('full'); const r = read(); r.chosen ??= r.transcripts[0].id; r[table] = [...(r[table] ?? []).filter(x => x.id !== row.id), row]; localStorage.setItem(KEY, JSON.stringify(r)); told.forEach(f => f()); },
    get: async (table, id) => table === 'recordings' ? { id, at: '', recorder: 'raw', whole: true, quality: read().quality === null ? null : quality(read().quality) } : (read()[table] ?? []).find(x => x.id === id) ?? null,
    all: async table => read()[table] ?? [], sound: async () => { if (globalThis.noSound) throw new Error('gone'); return wav(read().seconds ?? 20); }, remove: async () => {}, clear: async () => {},
  },
};`;
let built: Promise<string> | null = null;
const build = () => (built ??= (async () => {
  const b = await rolldown({ input: 'room', plugins: [{ name: 'room', resolveId: id => (id === 'room' ? '\0room' : null), load: id => (id === '\0room' ? `import { reviewTab } from ${JSON.stringify(resolve('admin/voice-lab/review/tab.ts'))}; import { doubtTab } from ${JSON.stringify(resolve('admin/voice-lab/doubt/tab.ts'))};
    for (const t of [reviewTab, doubtTab]) { const host = document.getElementById(t.id); if (host) t.mount(host, globalThis.lab); }` : null) }] });
  return (await b.generate({ format: 'iife' })).output[0].code;
})());
/** Opens the tab and gives every address the page asked for. */
export async function openRoom(page: Page, tab: 'review' | 'doubt', told: Told): Promise<string[]> {
  const asked: string[] = [], code = await build(); page.on('request', r => { if (!/^(blob|data):/.test(r.url())) asked.push(r.url()); });
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice lab</title><style>:root{color-scheme:dark;--bg:#0b1320;--ink:#eaf3fa;--mut:#a9bccb;--card:#16222f;--line:#2f4152;--main:#3abeff;--acc:#8fe3c4;--warn:#f2c26b;--bad:#ffb4b4}*{box-sizing:border-box}body{margin:0;padding:0 16px;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui}button,input,select{font:inherit;color:inherit}</style><main><h1>Voice lab</h1><p id="msg" role="status"></p><section id="${tab}"></section></main><script>${STAND_IN}</script><script>${code.replace(/<\/script/g, '<\\/script')}</script></html>` }));
  await page.addInitScript(t => { if (!localStorage.getItem('room')) localStorage.setItem('room', t); }, JSON.stringify(told)); await page.goto('http://lab.test/'); return asked;
}
export const kept = (page: Page, id = 't1') => page.evaluate(i => JSON.parse(localStorage.getItem('room')!).transcripts.find((t: { id: string }) => t.id === i), id);
export const player = (page: Page) => page.evaluate(() => { const a = document.querySelector('audio')!; return { at: a.currentTime, rate: a.playbackRate, paused: a.paused }; });
/** Nothing wider than the screen, and nothing to press smaller than 44 pixels. */
export const misfits = (page: Page) => page.evaluate(() => [
  ...(document.documentElement.scrollWidth > innerWidth ? [`page ${document.documentElement.scrollWidth} wide`] : []),
  ...[...document.querySelectorAll<HTMLElement>('main *')].flatMap(e => { const r = e.getBoundingClientRect(), name = `${e.tagName} ${(e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 30)}`; if (!r.width || e.closest('.rv-sr') || getComputedStyle(e).visibility === 'hidden') return []; return [...(r.right > innerWidth + 0.5 || r.left < -0.5 ? [`cut off: ${name}`] : []), ...(/^(BUTTON|INPUT|SELECT)$/.test(e.tagName) && (r.height < 43.9 || r.width < 43.9) ? [`small: ${name} ${r.width}x${r.height}`] : [])]; }),
]);
