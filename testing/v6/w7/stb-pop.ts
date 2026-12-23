// W7 round 2, lane STB: looks at one toast or one sheet the same way everywhere: words, colours, place, dimming, how long it stays and how it closes.
import { appendFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
export const OUT = process.env.STB_OUT ?? 'test-results/stb/';
export const keep = (o: unknown) => { appendFileSync(`${OUT}pops.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o).slice(0, 900)); };
const words = (page: Page) => page.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 300));
export async function toast(page: Page, name: string, press: () => Promise<unknown>) {
  await page.getByTestId('v6-toast').waitFor({ state: 'detached', timeout: 4000 }).catch(() => undefined);
  const box = page.getByTestId('v6-toast'); await press();
  if (!await box.waitFor({ timeout: 6000 }).then(() => true, () => false)) { await page.screenshot({ path: `${OUT}${name}.png` }); keep({ name, toast: null, words: await words(page) }); return; }
  const t0 = Date.now(), look = await box.evaluate(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e), t = getComputedStyle(e.querySelector('[role] *') ?? e); return { text: e.textContent, x: r.x, w: r.width, gap: innerHeight - r.bottom, bg: s.backgroundColor, radius: s.borderTopLeftRadius, color: t.color, size: t.fontSize, weight: t.fontWeight }; });
  await page.screenshot({ path: `${OUT}${name}.png` }); await box.waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined);
  keep({ name, look, ms: Date.now() - t0 });
}
export async function sheet(page: Page, name: string, open: () => Promise<unknown>, { back = false }: { back?: boolean } = {}) {
  const box = page.getByTestId('v6-sheet'), closed = () => box.waitFor({ state: 'detached', timeout: 2500 }).then(() => true, () => false), out: Record<string, unknown> = { name };
  await open(); if (!await box.waitFor({ timeout: 6000 }).then(() => true, () => false)) { await page.screenshot({ path: `${OUT}${name}.png` }); keep({ name, sheet: null, words: await words(page) }); return; }
  await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}${name}.png` });
  out.look = await box.evaluate(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { y: r.y, w: r.width, h: r.height, below: innerHeight - r.bottom, bg: s.backgroundColor, radius: s.borderTopLeftRadius, dim: getComputedStyle(e.parentElement!).backgroundColor, words: (e as HTMLElement).innerText.replace(/\s*\n\s*/g, ' | '), buttons: [...e.querySelectorAll('button,[role=button],[role=checkbox]')].map(b => b.getAttribute('aria-label') || b.textContent) }; });
  await page.mouse.click(195, 40); out.outside = await closed(); if (!out.outside) return keep(out);
  await open(); await box.waitFor(); await page.waitForTimeout(400); await page.keyboard.press('Escape'); out.escape = await closed();
  if (back) { if (out.escape) await open(); await box.waitFor(); await page.waitForTimeout(400); await page.goBack({ timeout: 4000 }).catch(() => undefined); await page.waitForTimeout(900); out.back = { url: page.url(), words: page.url().startsWith('http') ? await words(page) : '' }; await page.screenshot({ path: `${OUT}${name}-back.png` }); }
  keep(out);
}
