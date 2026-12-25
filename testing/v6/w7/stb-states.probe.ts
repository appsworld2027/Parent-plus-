// W7 round 2, lane STB: loading, error (with Try again) and offline on V6-SCR-25 to 54, on the fixtures, beside the prototype's own state simulator.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { differences, measure, prototype } from '../compare';
import { SCREENS, net, prepare } from './a11y-kit';
const OUT = process.env.STB_OUT ?? 'test-results/stb/', only = (process.env.SCR ?? '').split(',').filter(Boolean).map(Number), modes = (process.env.MODES ?? 'slow,500,offline').split(',');
const SIM: Record<string, string> = { slow: 'loading', 500: 'error', offline: 'offline' };
for (const [n, id, open] of SCREENS) if (n >= 25 && (!only.length || only.includes(n))) for (const mode of modes) test(`${n} ${id} ${mode}`, async ({ page, context, browser }) => {
  await prepare(page, {}, mode, n === 52 ? null : id); let err = '';
  const look = () => page.evaluate(() => ({ ids: [...new Set([...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!))].join(' '), words: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 260) }));
  const opening = open(page, {}).catch(e => { err = String(e).replace(/\u001b\[\d+m/g, '').slice(0, 140); });
  await page.getByTestId(`v6-${id}`).first().waitFor({ timeout: 40000 }).catch(() => { err ||= 'never shown'; });
  if (mode === 'offline') await context.setOffline(true);
  await page.waitForTimeout(mode === 'slow' ? 900 : 2500); const during = await look(); await page.screenshot({ path: `${OUT}${n}-${mode}.png` });
  if (mode !== 'slow') { await page.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 12000 }).catch(() => undefined); await page.screenshot({ path: `${OUT}${n}-${mode}.png` }); }
  await opening; const settled = await look();
  const reads = await page.evaluate(() => [...new Set((window as any).__net.log.filter((x: any) => x[3] !== 'ok').map((x: any) => `${x[0]} ${x[1].split('/').pop()}`))]);
  const p = await prototype(browser, id, { state: `setStage(7);S.sim='${SIM[mode]}'`, ms: 0 }); await p.locator('#p1').screenshot({ path: `${OUT}${n}-${mode}-v6.png` });
  const diff = differences(await measure(p, '#p1'), await measure(page, 'body'), ['9:41', '▂▄▆ ᯤ ▮']).slice(0, 14);
  await context.setOffline(false); await net(page, 'ok').catch(() => undefined);
  const again = page.getByRole('button', { name: /^Try again/i }), can = await again.count(); if (can) await again.first().click(); await page.waitForTimeout(can ? 1500 : 3500); const after = await look(); await page.screenshot({ path: `${OUT}${n}-${mode}-after.png` });
  appendFileSync(`${OUT}states.jsonl`, JSON.stringify({ n, id, mode, err, reads, during, settled, can, after, diff }) + '\n');
});
