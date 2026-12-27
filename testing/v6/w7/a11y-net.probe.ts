// Each screen meets a dead connection, a refusing server (500) and a server that never answers, from the moment it opens; then the network returns.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { OUT, SCREENS, net, prepare } from './a11y-kit';
const only = (process.env.SCR ?? '').split(',').filter(Boolean).map(Number), modes = (process.env.MODES ?? 'offline,500,hang').split(',');
test.use({ permissions: ['microphone'] });
for (const [n, id, open] of SCREENS) if (n >= 4 && n !== 11 && (!only.length || only.includes(n))) for (const mode of modes) test(`${n} ${id} ${mode}`, async ({ page, context }) => {
  await prepare(page, {}, mode, id); let err = '';
  const look = () => page.evaluate(() => ({ testids: [...new Set([...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!))].filter(x => /load|error|offline|empty/.test(x)), words: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 420), len: document.body.innerText.length }));
  const opening = open(page, {}).catch(e => { err = String(e).replace(/\u001b\[\d+m/g, '').slice(0, 140); });
  await page.getByTestId(`v6-${id}`).first().waitFor({ timeout: 40000 }).catch(() => { err ||= 'never shown'; });
  if (mode === 'offline') await context.setOffline(true);
  await page.waitForTimeout(1800); const early = await look(); await page.screenshot({ path: `${OUT}net-${n}-${mode}.png` });
  await opening; let late = null; if (mode === 'hang') { await page.waitForTimeout(20000); late = await look(); await page.screenshot({ path: `${OUT}net-${n}-${mode}-late.png` }); } else { const t0 = Date.now(); await page.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 14000 }).catch(() => undefined); (early as any).settled = Date.now() - t0; await page.waitForTimeout(400); late = await look(); await page.screenshot({ path: `${OUT}net-${n}-${mode}.png` }); }
  const reads = await page.evaluate(() => (window as any).__net.log.filter((x: any) => x[3] !== 'ok').map((x: any) => `${x[0]} ${x[1].split('/').pop()}`));
  await context.setOffline(false); await net(page, 'ok').catch(() => undefined);
  const again = page.getByRole('button', { name: /^Try again|^Retry/i }), can = await again.count(); let after = null; if (!can) { await page.waitForTimeout(3000); after = await look(); } if (can) { await again.first().click().catch(e => { err += String(e).slice(0, 80); }); await page.waitForTimeout(1500); after = await look(); }
  appendFileSync(`${OUT}net.jsonl`, JSON.stringify({ n, id, mode, err, early, late, reads: [...new Set(reads)], can, after }) + '\n');
});
