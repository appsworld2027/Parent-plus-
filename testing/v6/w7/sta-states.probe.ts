// W7 round 2, lane STA: each screen while it loads, when the server fails (then Try again), and when the connection goes after it opened.
import { appendFileSync, mkdirSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { SCREENS, net, prepare, reached } from './a11y-kit';
const OUT = `${process.env.W7_SHOTS ?? 'test-results/sta/'}`; mkdirSync(OUT, { recursive: true });
const only = (process.env.SCR ?? '').split(',').filter(Boolean).map(Number), modes = (process.env.MODES ?? 'slow,500,offline').split(',');
test.use({ permissions: ['microphone'] });
const words = (p: Page) => p.evaluate(() => ({ ids: [...new Set([...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!))].join(), w: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 330) }));
for (const [n, id, open] of SCREENS) if (n <= 24 && n !== 11 && (!only.length || only.includes(n))) for (const mode of modes) test(`${n} ${id} ${mode}`, async ({ page, context }) => {
  const out: any = { n, id, mode }, pic = (x: string) => page.screenshot({ path: `${OUT}${n}-${mode}${x}.png` });
  await prepare(page, {}, mode === 'offline' ? 'ok' : mode, mode === 'offline' ? null : id);
  const opening = open(page, {}).catch(e => { out.err = String(e).slice(0, 120); });
  await page.getByTestId(`v6-${id}`).first().waitFor({ timeout: 40000 }).catch(() => { out.err ??= 'never shown'; });
  if (mode === 'slow') { await page.waitForTimeout(500); out.first = await words(page); await pic(''); }
  await opening;
  if (mode === '500') { await page.waitForTimeout(2500); out.first = await words(page); await pic(''); await net(page, 'ok').catch(() => undefined); const again = page.getByRole('button', { name: /^Try again|^Retry/i }); out.can = await again.count(); if (out.can) { await again.first().click(); await page.waitForTimeout(1500); out.after = await words(page); } }
  if (mode === 'offline') { await reached(page, id).catch(() => undefined); await context.setOffline(true); await net(page, 'offline'); await page.waitForTimeout(700); out.first = await words(page); await pic(''); }
  out.reads = await page.evaluate(() => [...new Set((window as any).__net?.log.filter((x: any) => x[3] !== 'ok').map((x: any) => `${x[0]} ${x[1].split('/').pop()}`))]);
  appendFileSync(`${OUT}states.jsonl`, JSON.stringify(out) + '\n');
});
