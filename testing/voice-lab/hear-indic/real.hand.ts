// The real IndicConformer Hindi through the real page: a true download after a tap, a long recording, the memory before, during and after. Numbers: ../hear-MEASURED.md
import { readFileSync, readdirSync } from 'node:fs';
import { Resampler, toInts } from '../../../admin/voice-lab/record/resample.ts';
import { expect, test } from '../support/lab.ts';
import { recording } from '../support/samples.ts';
import { join_ } from '../support/sound.ts';

const HERE = 'testing/v6/ai-measure', notes = ['notes.json', 'notes-path.json'].flatMap(f => JSON.parse(readFileSync(`${HERE}/${f}`, 'utf8')).notes) as { id: string; language: string; room: string; text: string }[];
const wav = (f: string): Int16Array => { const b = readFileSync(f), r = new Resampler(b.readUInt32LE(24)), x = Float32Array.from({ length: (b.length - 44) >> 1 }, (_, i) => b.readInt16LE(44 + 2 * i) / 32768); return toInts(Float32Array.from([...r.push(x), ...r.flush()])); };
test('the real engine through the page', async ({ lab, page, browser }) => {
  const spoken = readdirSync(`${HERE}/voices`).map(f => ({ note: notes.find(n => n.id === f.split('_')[0])!, file: `${HERE}/voices/${f}` })).filter(s => s.note.language === 'hi').map(s => ({ text: s.note.text, pcm: wav(s.file) }));
  const all = join_(...spoken.map(s => s.pcm)), long = join_(all, all, all).slice(0, 180 * 16_000), truth = spoken.map(s => s.text).join(' '); await lab.give({ recording: recording({ id: 'rec-1' }), sound: all }); await lab.give({ recording: recording({ id: 'rec-2', at: '2026-12-30T11:00:00.000Z' }), sound: long });
  const cdp = await browser.newBrowserCDPSession(), memory = async (what: 'VmRSS' | 'VmHWM') => Math.max(...(await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter(p => p.type === 'renderer').map(p => Number(new RegExp(`${what}:\\s+(\\d+)`).exec(readFileSync(`/proc/${p.id}/status`, 'utf8'))?.[1] ?? 0) / 1024 | 0)), told: Record<string, unknown> = {};
  const tab = await lab.open('live'), card = tab.getByRole('listitem', { name: 'IndicConformer Hindi', exact: true }); await expect(card).toContainText('Needs download'); expect(lab.requests.filter(r => /huggingface|hf\.co|onnx/.test(r))).toEqual([]); told.open = await memory('VmRSS');
  let t = Date.now(); await card.getByRole('button', { name: 'Download 152 MB' }).click(); await expect(card).toContainText('✓ Ready', { timeout: 300_000 }); told.downloadMs = Date.now() - t; told.hosts = [...new Set(lab.requests.map(r => new URL(r.split(' ')[1]).host).filter(h => !h.startsWith('127.')))]; told.peakDownload = await memory('VmHWM');
  await page.reload(); await expect(card).toContainText('✓ Ready'); await page.waitForTimeout(3000); told.afterReload = await memory('VmRSS'); expect(page.workers().length).toBeLessThanOrEqual(2);
  for (const c of await tab.getByRole('group', { name: 'Engines to compare' }).getByRole('checkbox').all()) if (await c.isEnabled()) await c.setChecked((await c.getAttribute('value')) === 'indic-hindi'); await tab.getByLabel('What was really said').fill(truth);
  const column = tab.getByRole('article', { name: 'IndicConformer Hindi', exact: true });
  for (const id of ['rec-1', 'rec-2']) {
    await tab.getByLabel('Recording', { exact: true }).selectOption(id); await tab.getByLabel('What was really said').fill(id === 'rec-1' ? truth : ''); const before = lab.requests.length; t = Date.now(); await tab.getByRole('button', { name: 'Run all' }).click(); await expect(column).toContainText('Took', { timeout: 200_000 });
    told[id] = { seconds: (id === 'rec-1' ? all : long).length / 16_000, ms: Date.now() - t, said: (await column.innerText()).split('\n').filter(l => /Took|wrong|nobody/.test(l)), peak: await memory('VmHWM'), asked: lab.requests.slice(before) }; await page.waitForTimeout(4000); (told[id] as Record<string, unknown>).fourSecondsLater = await memory('VmRSS');
  }
  told.kept = (await lab.stored()).recordings.length; console.log(JSON.stringify(told, null, 1));
});
