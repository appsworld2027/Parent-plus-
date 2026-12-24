// Lane RVC, QA-DEF-14200 (fixtures). EXPECTED (written first): Share on the QR screen hands over one picture, the screen's own panel: dark code on white, "Opens your coaching page", no class times; it scans to the page's address.
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import jsQR from 'jsqr';
import { button, go, open, SUBJECTS } from '../identityFixture';
import { decode } from '../pixels';
import { say, R } from './rvc-kit';
for (const i of [0, 1]) test(`qr ${i}`, async ({ page }) => { await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })); await open(page, SUBJECTS[i], { live: true }); await go(page, 'qr'); await page.waitForTimeout(500); await page.screenshot({ path: `${R}shots/qr-screen-${i}.png` }); const names: string[] = []; const d = page.waitForEvent('download', { timeout: 15000 }); page.on('download', x => names.push(x.suggestedFilename())); await button(page, 'Share').click(); await (await d).saveAs(`${R}shots/qr-file-${i}.png`); await page.waitForTimeout(1500);
  const s = decode(readFileSync(`${R}shots/qr-file-${i}.png`)), a = new Uint8ClampedArray(s.w * s.h * 4); for (let k = 0; k < s.w * s.h; k++) { a.set(s.rgb.subarray(k * 3, k * 3 + 3), k * 4); a[k * 4 + 3] = 255; } say('files', names, s.w, s.h, 'scans to', jsQR(a, s.w, s.h)?.data ?? 'nothing'); });
