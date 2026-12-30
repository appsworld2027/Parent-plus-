// What every Voice lab browser test starts from:
//   import { test, expect } from './support/lab.ts';
//   test('...', async ({ lab, page }) => { await lab.give({ transcript: keptTranscript() }); lab.server.doors.transcribe = () => ({ ok: false, code: 'FULL' }); const tab = await lab.open('live'); ... });
// The page is built from the source of this moment, in memory, so nobody has to build or commit files to test. It runs under the headers of vercel.json.
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import type { KeptFeedback, KeptRecording, KeptTranscript, Tab } from '../../../admin/voice-lab/tab.ts';
import type { Inputs } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { pretendMicrophone, type Microphone } from './microphone.ts';
import { INPUTS, recording } from './samples.ts';
import { StandIn } from './server.ts';
import { speechLike } from './sound.ts';

type Built = { files: Record<string, string>; store: string };
export type Give = { /** Left out: a finished one with the id the transcript asks for. */ recording?: KeptRecording; /** Samples of 16 kHz; left out: 6 seconds of invented talk. */ sound?: Int16Array; transcript?: KeptTranscript; feedback?: KeptFeedback; /** null: a first visit, nothing typed yet. */ inputs?: Inputs | null };
export type LabTest = {
  server: StandIn; mic: Microphone; /** Every request of the page and its workers, as "METHOD address". */ requests: string[];
  /** Puts rows on the device, before `open` or before a reload. */ give(what: Give): Promise<void>;
  /** Signed in as admin, page open, this tab shown. Gives the place of the tab. */ open(tab?: Tab['id']): Promise<Locator>;
  /** Shows another tab of the open page. */ go(tab: Tab['id']): Promise<Locator>;
  /** Everything on the device: rows of the three tables and the number of sound pieces. */ stored(): Promise<{ recordings: KeptRecording[]; transcripts: KeptTranscript[]; feedback: KeptFeedback[]; pieces: number }>;
  /** The kept sound of a recording as a WAV. */ sound(id: string): Promise<Uint8Array>;
  /** Script errors and things the security header refused. The test fails when there are any; empty it where a test makes one on purpose. */ faults: string[];
};
const PORTAL = '/test/empty.html';

export const test = base.extend<{ lab: LabTest }, { built: Built }>({
  built: [async ({}, use) => { const b = await import('../../../scripts/build-voice-lab.mjs' as string); await use({ files: await b.build(), store: await b.one('admin/voice-lab/store.ts', 'es') }); }, { scope: 'worker' }],
  lab: async ({ page, context, built }, use) => {
    const server = await new StandIn().start(built.files, { [PORTAL]: '<!doctype html><title>Empty</title>', '/test/store.js': built.store }), requests: string[] = [], faults: string[] = [];
    context.on('request', q => { if (!q.url().includes('/test/')) requests.push(`${q.method()} ${q.url()}`); });
    page.on('pageerror', e => faults.push(String(e))); page.on('console', m => { if (m.type() === 'error' && /Content Security Policy|Uncaught/.test(m.text())) faults.push(m.text()); });
    // A second page of the same address: it writes to and reads from the same device store.
    const aside = async <T, A>(run: (a: A) => Promise<T>, a: A): Promise<T> => { const p = await context.newPage(); try { await p.goto(server.page + PORTAL); return await p.evaluate(run as any, a as any) as T; } finally { await p.close(); } };
    const mic = await pretendMicrophone(page); let first = true;
    const lab: LabTest = {
      server, mic, requests, faults,
      async give(what) {
        if (what.inputs !== undefined) first = false; const wants = what.transcript?.recording ?? 'rec-1', samples = what.sound ?? (what.recording || what.transcript || what.feedback ? speechLike(6) : null);
        await aside(async g => {
          const { openStore } = await import('/test/store.js' as string), s = openStore();
          if (g.inputs) localStorage.setItem('voice-lab-inputs', JSON.stringify(g.inputs));
          if (g.recording && g.sound !== null && !(await s.get('recordings', g.recording.id))) { await s.put('recordings', g.recording); const b = Uint8Array.from(atob(g.sound), c => c.charCodeAt(0)), all = new Int16Array(b.buffer); for (let i = 0; i * 32000 < all.length; i++) await s.addPiece(g.recording.id, i, all.slice(i * 32000, (i + 1) * 32000)); }
          if (g.transcript) await s.put('transcripts', g.transcript); if (g.feedback) await s.put('feedback', g.feedback); s.close();
        }, { inputs: what.inputs ?? null, recording: what.recording ?? (samples ? recording({ id: wants }) : null), sound: samples && Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength).toString('base64'), transcript: what.transcript ?? null, feedback: what.feedback ?? null });
      },
      async open(tab = 'record') {
        if (first) { first = false; await lab.give({ inputs: INPUTS }); }
        await page.goto(server.page + '/admin/courses.html'); await page.evaluate(t => { sessionStorage.setItem('cp_admin', JSON.stringify({ a: t, r: 'stand-in-renew', until: Date.now() + 3_000_000 })); }, server.token);
        await page.goto(`${server.page}/admin/voice.html#${tab}`); return shown(page, tab);
      },
      async go(tab) { await page.locator(`#tab-${tab}`).click(); return shown(page, tab); },
      stored: () => aside(async () => { const { openStore } = await import('/test/store.js' as string), s = openStore(); const all = { recordings: await s.all('recordings'), transcripts: await s.all('transcripts'), feedback: await s.all('feedback'), pieces: await s.pieces() }; s.close(); return all; }, null),
      sound: async id => Buffer.from(await aside(async i => { const { openStore } = await import('/test/store.js' as string), s = openStore(), b: Uint8Array = await s.sound(i); s.close(); let t = ''; for (let k = 0; k < b.length; k += 32768) t += String.fromCharCode(...b.subarray(k, k + 32768)); return btoa(t); }, id), 'base64'),
    };
    await use(lab); await server.stop(); expect(faults, 'script errors, or things the security header refused').toEqual([]);
  },
});
async function shown(page: Page, tab: string) { const panel = page.locator(`#panel-${tab}`); await expect(panel).toBeVisible(); return panel; }
export { expect };
