// QA-DEF-502 re-check at 1280x800 then finish parent B's child.
import { open, snap, BASE, save } from './lib.mjs';
import { STATE, signinVia, dump } from './common.mjs';
const { browser, ctx, page, diag } = await open({ width: 1280, height: 800 });
const notes = [];
try {
  await signinVia(page, BASE, '/parent', 'parentB');
  await page.getByRole('button', { name: 'Add my first child', exact: true }).waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByLabel('Child name', { exact: true }).fill('Kabir Test');
  const save1 = page.getByRole('button', { name: 'Save child', exact: true });
  notes.push('Save child rect at 1280x800: ' + await save1.evaluate(el => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return `${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}; element at centre is self: ${el.contains(top)}`; }));
  await snap(page, 'QA-DEF-502', '01-recheck-1280x800');
  try { await save1.click({ timeout: 6000 }); notes.push('normal click worked'); } catch (e) { notes.push('normal click failed (intercepted/out of view)'); 
    await page.mouse.wheel(0, 2000); await page.waitForTimeout(500);
    try { await save1.click({ timeout: 6000 }); notes.push('click after wheel scroll worked'); } catch { notes.push('click after wheel scroll failed; using keyboard'); await save1.focus(); await page.keyboard.press('Enter'); }
  }
  await page.getByRole('tab', { name: 'Choose child Kabir Test', exact: true }).waitFor({ timeout: 60000 });
  await page.waitForTimeout(2000); await snap(page, 'Q21-parentB', '07-home-1280');
  await ctx.storageState({ path: STATE('parentB') });
  console.log('OK', notes);
} catch (e) { console.log('ERR', String(e).slice(0, 300), notes); await dump(page, 'fail'); }
save('diag-02b-parentB.json', { notes, diag });
await browser.close();
