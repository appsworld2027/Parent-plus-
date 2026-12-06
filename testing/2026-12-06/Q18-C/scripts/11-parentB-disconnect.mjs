// Q21: parent B checks own reaction survived A's removal probe, tours 1280x800, then disconnects the coach;
// afterwards B must lose feedback, attendance and messages for that link; coach sees the connection ended.
import { open, snap, BASE, save } from './lib.mjs';
import { login, dump, ACADEMY } from './common.mjs';
const notes = [];
const { browser, page, diag } = await open({ width: 1280, height: 800 });
const captured = []; page.on('response', async r => { if (r.url().includes('feedback_reactions') || r.url().includes('family_messages')) { try { captured.push(r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 120) + ' => ' + (await r.text()).slice(0, 200)); } catch {} } });
const body = async () => await page.locator('body').innerText();
try {
  await login(page, BASE, 'parentB'); await page.waitForTimeout(6000);
  if (process.argv[2] !== 'skiptour') {
  const b = await body();
  notes.push(`B home: own note=${b.includes('Q21 fictional note: Kabir')} reaction line=${(b.match(/(Thank you|Helpful|We will try this) · sent to coach/) || ['none'])[0]} A data=${/Mira Test|parentA/.test(b)} attendance=${(b.match(/Coach recorded: \w+/) || ['none'])[0]}`);
  await snap(page, 'Q21-parentB-1280', '01-home');
  for (const t of ['Week', 'Together', 'Explore']) { try { await page.getByRole('tab', { name: 'Parent ' + t, exact: true }).click({ timeout: 5000 }); } catch { notes.push('1280 tab not clickable ' + t); } await page.waitForTimeout(1200); await snap(page, 'Q21-parentB-1280', `0${['Week', 'Together', 'Explore'].indexOf(t) + 2}-${t.toLowerCase()}`); }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: `Disconnect ${ACADEMY}`, exact: true }).click(); await page.waitForTimeout(1000);
  await snap(page, 'core-parent-identity-X-034', '01-disconnect-sheet');
  await page.getByRole('checkbox', { name: 'Disconnect this coach connection', exact: true }).click(); await page.waitForTimeout(800);
  await snap(page, 'core-parent-identity-X-034', '02-confirm');
  await page.getByRole('button', { name: 'Confirm disconnect coach', exact: true }).click(); await page.waitForTimeout(5000);
  notes.push('after disconnect status: ' + (await page.getByRole('status').allInnerTexts()).join(' / ').slice(0, 200) + ' alerts: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200));
  await page.reload(); await page.waitForTimeout(7000);
  const a = await body();
  notes.push(`after reload: note visible=${a.includes('Q21 fictional note: Kabir')} messages thread=${a.includes('Messages with')} coach msg=${a.includes('Q21 fictional coach message')} attendance=${a.includes('Coach recorded')} academy listed=${a.includes(ACADEMY)} signals=${a.includes('Running late')}`);
  await snap(page, 'core-parent-identity-X-034', '03-after-reload-home');
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await page.waitForTimeout(1200);
  await snap(page, 'core-parent-identity-X-034', '04-explore-after');
} catch (e) { notes.push('ERR ' + String(e).slice(0, 300)); await dump(page, 'fail'); }
const c = await open();
try {
  await login(c.page, BASE, 'coach');
  await c.page.getByRole('tab', { name: /Students/ }).click();
  await c.page.getByRole('button', { name: 'View profile for Kabir Test', exact: true }).click(); await c.page.waitForTimeout(3000);
  const t = await c.page.locator('body').innerText();
  notes.push('coach Kabir profile: ' + (t.match(/Parent connection[\s\S]{0,200}/) || [''])[0].replace(/\n/g, ' | ') + ' || messages: ' + (t.match(/\nMessages\n[\s\S]{0,300}/) || [''])[0].replace(/\n/g, ' | '));
  const m = c.page.getByText(/connection has ended|not connected/).first(); if (await m.count()) await m.scrollIntoViewIfNeeded();
  await snap(c.page, 'p-messages-SC-017', '01-coach-after-parent-disconnect');
} catch (e) { notes.push('coach ERR ' + String(e).slice(0, 200)); }
save('diag-11-parentB-disconnect.json', { notes, captured, diag });
for (const n of notes) console.log('-', n);
await browser.close(); await c.browser.close();
