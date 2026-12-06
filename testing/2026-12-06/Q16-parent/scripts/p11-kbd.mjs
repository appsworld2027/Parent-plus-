import { BASE, state, save, launch, page, shot, note, flush, result } from './lib.mjs';
const b = await launch(); const p = await page(b);
await p.goto(BASE + '/parent', { waitUntil: 'networkidle' });
await p.getByLabel('Email address', { exact: true }).fill(state.parentA); await p.getByLabel('Password', { exact: true }).fill(state.pw);
await p.getByLabel('Password', { exact: true }).focus(); await p.keyboard.press('Enter');
let enterOk = false; try { await p.getByRole('tab', { name: /^Choose child/ }).first().waitFor({ timeout: 12000 }); enterOk = true; } catch {}
await shot(p, 'core-parent-workspace-X-022', '03-enter-in-password');
let tabOk = enterOk;
if (!enterOk) { await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); const f = await p.evaluate(() => document.activeElement?.textContent?.trim()); note('focus', f); await p.keyboard.press('Enter'); try { await p.getByRole('tab', { name: /^Choose child/ }).first().waitFor({ timeout: 20000 }); tabOk = true; } catch {} }
const log = [];
if (tabOk) { await p.getByRole('button', { name: 'Log a family moment', exact: true }).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800); log.push('sheet:' + await p.getByRole('heading', { name: 'Save a little moment' }).count()); log.push('focus-after-open:' + await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName))); await p.keyboard.press('Escape'); await p.waitForTimeout(800); log.push('after-esc-sheet:' + await p.getByRole('heading', { name: 'Save a little moment' }).count()); log.push('focus-after-close:' + await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName))); await shot(p, 'core-parent-workspace-X-022', '04-keyboard-sheet-escape'); }
state.kbd2 = { enterOk, tabOk, log }; save(); note('kbd2', JSON.stringify(state.kbd2));
flush('p11'); await b.close();
