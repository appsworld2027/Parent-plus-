#!/usr/bin/env node
// Makes the pictures that WhatsApp and Facebook show for a coach's link (V6.5 section 5.2): one 1200 x 630 JPEG for every wide character of the content library,
// and one for every avatar, for a coach without a gender (V6-R-46): the avatar on its accent circle, on the ground of the library's fallback look.
// Usage: node scripts/build-link-pictures.mjs   Run it again only when a character or an avatar changes. Nothing is drawn while a parent waits.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const WIDTH = 1200, HEIGHT = 630, LIMIT = 300_000, LIST = 'src/library/data/link-pictures.json';
const json = f => JSON.parse(readFileSync(`src/library/data/${f}`, 'utf8')), all = json('media.json'), look = json('look.json'), pictures = [...all.filter(m => m.kind === 'scene'), ...all.filter(m => m.kind === 'avatar')];
const theme = look.themes.find(t => t.id === look.fallback.theme).colors, ground = [theme.panelFrom, theme.panelTo, look.palettes.find(p => p.id === look.fallback.palette).accent];
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), page = await browser.newPage(), made = [];
for (const m of pictures) {
  const face = m.kind === 'avatar', id = m.id.replace(face ? '/' : 'scene/', face ? '-' : '');
  const src = `data:image/${face ? 'webp' : 'jpeg'};base64,${readFileSync(`public${m.files.at(-1).path}`).toString('base64')}`;
  // The whole width; what is too high is cut off at the bottom, so that no head is cut.
  const url = await page.evaluate(async ([from, w, h, ground]) => {
    const img = new Image(); img.src = from; await img.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (ground) { const d = img.naturalHeight, x = (w - d) / 2, y = (h - d) / 2, fill = g.createLinearGradient(0, 0, w, h); fill.addColorStop(0, ground[0]); fill.addColorStop(1, ground[1]); g.fillStyle = fill; g.fillRect(0, 0, w, h);
      g.beginPath(); g.arc(w / 2, h / 2, d / 2, 0, 2 * Math.PI); g.clip(); g.fillStyle = ground[2]; g.fillRect(x, y, d, d); g.drawImage(img, x, y); }
    else g.drawImage(img, 0, 0, w, w * img.naturalHeight / img.naturalWidth); return c.toDataURL('image/jpeg', 0.86);
  }, [src, WIDTH, HEIGHT, face ? ground : null]);
  const bytes = Buffer.from(url.split(',')[1], 'base64'); if (bytes.length >= LIMIT) throw new Error(`${m.id}: ${bytes.length} bytes, the limit is ${LIMIT}`);
  made.push({ bytes, entry: { id: `link/${id}`, kind: 'link', subject: m.subject, alt: m.alt, files: [{ width: WIDTH, height: HEIGHT, path: `/library/link-${id}.${createHash('sha256').update(bytes).digest('hex').slice(0, 10)}.jpg` }], status: 'ready', gender: m.gender } });
}
await browser.close();
for (const f of readdirSync('public/library')) if (f.startsWith('link-')) rmSync(`public/library/${f}`);
for (const { bytes, entry } of made) writeFileSync(`public${entry.files[0].path}`, bytes);
writeFileSync(LIST, `${JSON.stringify(made.map(x => x.entry), null, 1)}\n`);
console.log(`${made.length} pictures, ${Math.round(Math.max(...made.map(x => x.bytes.length)) / 1000)} KB at most`);
