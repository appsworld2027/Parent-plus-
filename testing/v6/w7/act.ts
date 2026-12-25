// Lane ACT helpers: a signed-in visit, ways to each screen, and what a tap does.
import type { Browser, Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b } from './real';
export const DIR = '/tmp/claude-0/s/088294314898/scratchpad/act/';
export async function visit(browser: Browser, who = process.env.ACT ?? 'main') {
  const context = await browser.newContext({ storageState: `${DIR}${who}.json`, viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const kept = JSON.parse(readFileSync(`${DIR}${who}.session.json`, 'utf8')) as Record<string, string>;
  await context.addInitScript(k => { if (location.protocol.startsWith('http') && !sessionStorage.getItem('act')) { for (const [n, v] of Object.entries(k)) sessionStorage.setItem(n, v); sessionStorage.setItem('act', '1'); } }, kept);
  return context.newPage();
}
export async function remember(page: Page, who: string) { await page.context().storageState({ path: `${DIR}${who}.json` }); writeFileSync(`${DIR}${who}.session.json`, JSON.stringify(await page.evaluate(() => ({ ...sessionStorage })))); }
/** The local PostgREST now and then reloads its schema (503): that is the stack's, so the visit is opened again. */
export async function home(page: Page) {
  for (let n = 0; ; n++) { await page.goto('/'); try { await page.getByTestId(/^v6-(today|b_schedule|a_)/).first().waitFor({ timeout: 8000 }); await page.getByRole('button', { name: 'Menu' }).or(page.getByTestId('v6-b_schedule')).first().waitFor({ timeout: 4000 }); await page.waitForTimeout(400); return; } catch (e) { if (n > 4) throw e; await page.waitForTimeout(3000); } }
}
/** "name" a button by its start, "=name" exact, "~text" by text, "@label:value" fills, "#n" waits n ms, "sh:name" screenshot. */
export async function walk(page: Page, steps: string[]) {
  for (const s of steps) {
    if (s.startsWith('#')) await page.waitForTimeout(Number(s.slice(1)));
    else if (s.startsWith('sh:')) await page.screenshot({ path: `${DIR}${s.slice(3)}.png` });
    else if (s.startsWith('@')) { const i = s.indexOf(':'); await page.getByLabel(s.slice(1, i), { exact: true }).last().fill(s.slice(i + 1)); }
    else if (s.startsWith('2:')) { await b(page, new RegExp('^' + s.slice(2).replace(/[+?.()]/g, '\\$&'))).last().dblclick(); await page.waitForTimeout(900); } // two quick taps
    else if (s.startsWith('box:')) { await page.getByRole('checkbox').first().click(); }
    else if (s.startsWith('tab:')) { await b(page, new RegExp(s.slice(4) + '$')).last().click(); await page.waitForTimeout(500); }
    else if (s.startsWith('~')) await page.getByText(s.slice(1)).last().click();
    else { const esc = s.replace(/^=/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const l = s.startsWith('=') ? b(page, s.slice(1)) : page.getByRole('button', { name: new RegExp('^' + esc) }); await l.or(page.getByRole('radio', { name: new RegExp('^' + esc) })).or(page.getByRole('tab', { name: new RegExp('^' + esc) })).or(page.getByRole('checkbox', { name: new RegExp('^' + esc) })).first().click(); await page.waitForTimeout(450); }
  }
}
export const state = (page: Page) => page.evaluate(() => ({ route: [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!).find(t => t !== 'v6-body' && !/toast/.test(t)) ?? 'EARLIER', words: (document.body as HTMLElement).innerText.replace(/\s*\n\s*/g, ' | ') }));
