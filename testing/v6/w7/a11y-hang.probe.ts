// The real services answer after 3 s, or never: what Today, Classes, Students, Feedback and Fees show, and for how long. And the ticking timer with reduced motion.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, onboard } from './real';
import { OUT } from './a11y-kit';
const say = (o: object) => { appendFileSync(`${OUT}hang.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o).slice(0, 700)); };
test('slow and silent', async ({ page }) => { test.setTimeout(300_000);
  await onboard(page, { email: `a11yhang${Date.now().toString(36)}@example.test`, name: 'Ananya Rao', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 9pm Beginners' }); await page.waitForTimeout(2600);
  const tick = async () => { const a = await b(page, /^Next class/).first().innerText(); await page.waitForTimeout(2200); return [a, await b(page, /^Next class/).first().innerText()].map(x => x.replace(/\s+/g, ' ').slice(0, 60)); };
  await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1200); say({ timer: 'full motion', seen: await tick() }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(500); say({ timer: 'reduced motion', seen: await tick() }); await page.screenshot({ path: `${OUT}timer-reduced.png` }); await page.emulateMedia({ reducedMotion: 'no-preference' });
  const state = () => page.evaluate(() => document.querySelector('[data-testid=v6-error]') ? 'error' : document.querySelector('[data-testid=v6-loading]') ? 'loading' : `content ${document.body.innerText.length}`);
  const REST = /127\.0\.0\.1:54321\/rest|localhost:54321\/rest|\/rest\/v1\//; let mode: 'slow' | 'never' = 'slow';
  await page.route(REST, async r => { if (r.request().method() === 'OPTIONS') return r.continue(); if (mode === 'slow') { await new Promise(k => setTimeout(k, 3000)); return r.continue().catch(() => undefined); } /* never answered */ });
  for (const m of ['slow', 'never'] as const) { mode = m; for (const [id, name] of [['classes', /Classes$/], ['students', /Students$/], ['feedback', /Feedback$/], ['today', /Today$/]] as const) { await b(page, name).last().click(); const t0 = Date.now(), log: string[] = []; let last = ''; while (Date.now() - t0 < (m === 'slow' ? 12000 : 70000)) { const s = await state(); if (s.split(' ')[0] !== last) { log.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`); last = s.split(' ')[0]; if (log.length === 1) await page.screenshot({ path: `${OUT}hang-${m}-${id}.png` }); } if (last === 'error' || last === 'content') break; await page.waitForTimeout(250); } say({ mode: m, id, log }); if (m === 'never' && id === 'students') break; } }
});
