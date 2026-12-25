// W7 lane PRIV (b): no child's name on any identity screen, in any downloaded file, in the QR code, title or address.
import { test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
// @ts-ignore -- pngjs ships no types; used only to read a picture in this test
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { inflateSync } from 'node:zlib';
import { open, go, SUBJECTS, HOST, button, type ScreenName } from './privIdentity';
import { SHOTS } from './real';
const KIDS = ['Mira S', 'Om Patil', 'Joy Fernandes', 'आरव शर्मा', 'Zoë Khan', 'Kabir'], RE = /mira|\bom\b|patil|\bjoy\b|fernandes|आरव|शर्मा|zo[eë]|khan|kabir/i;
for (const [mode, live, names] of [['draft', false, ['Mira S', 'Kabir and Zoe', 'आरव शर्मा']], ['live-clean', true, ['Class group', 'Beginners', 'Advanced']], ['live-raw', true, ['Mira S', 'Kabir and Zoe', 'आरव शर्मा']]] as const)
  test(`kit ${mode}`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.addInitScript(() => { const w = window as any; w.__clip = []; w.__sh = []; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { w.__clip.push(t); } }, configurable: true }); });
    await open(page, SUBJECTS[0], { live, names: [...names], kids: KIDS } as never);
    for (const s of ['page', 'kit', 'card', 'qr', 'wa', 'brochure', 'creative', 'share'] as ScreenName[]) {
      if (s !== 'page') { await page.goto(`https://${HOST}/`); await page.getByTestId('v6-today').waitFor(); }
      await go(page, s); const words = await page.getByTestId(`v6-${s}`).innerText(), alt = await page.evaluate(() => [...document.querySelectorAll('[aria-label],[alt],[title]')].map(e => ['aria-label', 'alt', 'title'].map(a => e.getAttribute(a)).join(' ')).join('|'));
      let line = `${mode} ${s}: screen ${RE.exec(words)?.[0] ?? 'clean'}; labels ${RE.exec(alt)?.[0] ?? 'clean'}; title "${await page.title()}"; url ${page.url()}`;
      await page.screenshot({ path: `${SHOTS}priv-kit-${mode}-${s}.png` });
      if (['card', 'qr', 'wa', 'brochure', 'creative'].includes(s)) {
        const got: string[] = []; page.on('download', async d => { const f = `${SHOTS}priv-dl-${mode}-${s}-${d.suggestedFilename()}`; await d.saveAs(f); got.push(f); });
        await button(page, 'Share').click().catch(e => console.log('no share', String(e).slice(0, 80))); await page.waitForTimeout(2500); page.removeAllListeners('download');
        for (const f of got) { const buf = readFileSync(f); let extra = '';
          if (f.endsWith('.png')) { const p = PNG.sync.read(buf); const q = jsQR(new Uint8ClampedArray(p.data), p.width, p.height); extra = `${p.width}x${p.height} QR=${q?.data ?? 'none'}`; }
          else { let t = buf.toString('latin1'); for (const m of [...t.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)]) try { t += inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch { /* plain */ } extra = 'text ' + (RE.exec(t)?.[0] ?? 'clean') + ' ' + [...t.matchAll(/\(((?:[^()\\]|\\.)*)\)\s*Tj/g)].map(x => x[1]).join(' / ').slice(0, 500); }
          line += `\n     file ${f.split('/').pop()} ${buf.length}B ${extra}`; }
        if (!got.length) line += '\n     no file made';
      }
      if (s === 'share') { await page.getByRole('button', { name: /Web page link/ }).click().catch(() => undefined); await page.waitForTimeout(400); line += ` clipboard ${JSON.stringify(await page.evaluate(() => (window as any).__clip))}`; }
      console.log(line);
    }
  });
