// Q21: quick signals on the LATER class today (second card): send, replace, reload, coach view, undo.
import { open, snap, BASE, save } from './lib.mjs';
import { dump, login } from './common.mjs';
const notes = [];
const p = await open(); const page = p.page;
const cards = () => page.locator('div').filter({ has: page.getByRole('button', { name: 'Running late', exact: true }) }).filter({ hasText: 'Q21 Clay' });
try {
  await login(page, BASE, 'parentA'); await page.waitForTimeout(5000);
  const late = page.getByRole('button', { name: 'Missing today', exact: true }).nth(1);
  await late.scrollIntoViewIfNeeded(); await late.click(); await page.waitForTimeout(3500);
  notes.push('after Missing today (2nd card): ' + ((await page.locator('body').innerText()).match(/[^\n]*sent to coach at[^\n]*/g) || ['none']).join(' | '));
  notes.push('alerts: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200));
  await snap(page, 'p-quick-signals-SC-003', '02-sent-later-class');
  const drop = page.getByRole('button', { name: 'Dropped off', exact: true }).nth(1);
  await drop.dblclick(); await page.waitForTimeout(3500);
  notes.push('after Dropped off dblclick: ' + ((await page.locator('body').innerText()).match(/[^\n]*sent to coach at[^\n]*/g) || ['none']).join(' | '));
  await snap(page, 'p-quick-signals-SC-005', '01-replaced');
  await page.reload(); await page.waitForTimeout(6000);
  notes.push('after reload: ' + ((await page.locator('body').innerText()).match(/[^\n]*sent to coach at[^\n]*/g) || ['none']).join(' | '));
  await page.getByRole('button', { name: 'Dropped off', exact: true }).nth(1).scrollIntoViewIfNeeded();
  await snap(page, 'p-quick-signals-SC-004', '01-after-reload');
} catch (e) { notes.push('ERR parent ' + String(e).slice(0, 250)); }
const c = await open(); 
try {
  await login(c.page, BASE, 'coach'); await c.page.waitForTimeout(5000);
  const b = await c.page.locator('body').innerText();
  notes.push('coach Today signal lines: ' + (b.match(/[^\n]*(Dropped off|Missing today|Running late)[^\n]*/g) || ['none']).slice(0, 5).join(' | '));
  notes.push('coach Today reaction lines: ' + (b.match(/[^\n]*(Thank you|reaction)[^\n]*/gi) || ['none']).slice(0, 5).join(' | '));
  notes.push('coach Today message lines: ' + (b.match(/[^\n]*(Q21 reply|new message)[^\n]*/gi) || ['none']).slice(0, 5).join(' | '));
  const sig = c.page.getByText(/Dropped off/).first(); if (await sig.count()) await sig.scrollIntoViewIfNeeded();
  await snap(c.page, 'p-quick-signals-SC-007', '01-coach-today');
  const r = c.page.getByText(/Thank you/i).first(); if (await r.count()) { await r.scrollIntoViewIfNeeded(); await snap(c.page, 'p-reactions-SC-005', '01-coach-counts'); }
} catch (e) { notes.push('ERR coach ' + String(e).slice(0, 250)); }
try {
  const undo = page.getByRole('button', { name: /Undo/ }).first();
  await undo.scrollIntoViewIfNeeded(); await undo.click(); await page.waitForTimeout(3500);
  notes.push('after undo: ' + ((await page.locator('body').innerText()).match(/[^\n]*sent to coach at[^\n]*/g) || ['none']).join(' | '));
  await snap(page, 'p-quick-signals-SC-006', '01-undone');
  await c.page.reload(); await c.page.waitForTimeout(6000);
  notes.push('coach after undo: ' + ((await c.page.locator('body').innerText()).match(/[^\n]*(Dropped off|Missing today|Running late)[^\n]*/g) || ['none']).slice(0, 3).join(' | '));
  await snap(c.page, 'p-quick-signals-SC-006', '02-coach-after-undo');
} catch (e) { notes.push('ERR undo ' + String(e).slice(0, 250)); }
save('diag-06-signals.json', { notes, parent: p.diag, coach: c.diag });
console.log(notes);
await p.browser.close(); await c.browser.close();
