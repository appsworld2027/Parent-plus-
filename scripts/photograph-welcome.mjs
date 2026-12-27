#!/usr/bin/env node
// Photographs the four app screens of Welcome from the running app and puts them into the content library (V6-R-49). Run it again whenever Today, Attendance, Feedback or Fees changes its look.
// Usage: node scripts/photograph-welcome.mjs   (PLAYWRIGHT_BASE_URL: an app that is already running)
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const NAMES = ['today', 'attendance', 'feedback', 'fees'], WIDTH = 520, HEIGHT = 938, MEDIA = 'src/library/data/media.json', PHONE = 'src/onboarding/welcomePictures.native.ts';
const taken = mkdtempSync(join(tmpdir(), 'welcome-'));
const run = spawnSync('npx', ['playwright', 'test', '-c', 'playwright.v6.config.ts', '--trace', 'off', '--reporter=line'], { stdio: 'inherit', env: { ...process.env, V6_WELCOME_PHOTOS: taken } });
if (run.status !== 0) { console.error('A screen could not be photographed. Nothing was changed.'); process.exit(1); }
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), page = await browser.newPage();
let media = readFileSync(MEDIA, 'utf8'), phone = readFileSync(PHONE, 'utf8');
for (const name of NAMES) {
  const png = readFileSync(join(taken, `${name}.png`)).toString('base64');
  const jpeg = Buffer.from((await page.evaluate(async ([src, w, h]) => { const img = new Image(); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.88); }, [`data:image/png;base64,${png}`, WIDTH, HEIGHT])).split(',')[1], 'base64');
  const was = new RegExp(`/library/(screen-${name}\\.\\w{10}\\.jpg)`).exec(media)[1], now = `screen-${name}.${createHash('sha256').update(jpeg).digest('hex').slice(0, 10)}.jpg`;
  renameSync(`public/library/${was}`, `public/library/${now}`); writeFileSync(`public/library/${now}`, jpeg);
  media = media.replaceAll(was, now); phone = phone.replaceAll(was, now);
  console.log(`${was} -> ${now}  ${Math.round(jpeg.length / 1000)} KB`);
}
await browser.close(); rmSync(taken, { recursive: true });
const entries = JSON.parse(media); for (const e of entries) if (e.kind === 'screen' && NAMES.includes(e.id.slice(7))) e.status = 'ready';
writeFileSync(MEDIA, `${JSON.stringify(entries, null, 1)}\n`); writeFileSync(PHONE, phone);
