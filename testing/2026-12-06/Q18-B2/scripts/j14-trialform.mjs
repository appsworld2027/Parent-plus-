import { open, BASE, shot, texts, controls } from './lib.mjs';
const TOK = process.env.TOK; const VP = process.env.VP === 'desk' ? { width: 1280, height: 800 } : { width: 390, height: 844 }; const T = process.env.VP || 'mob';
const { browser, page, log } = await open(VP); let calls = 0;
page.on('response', async r => { if (r.url().includes('/rpc/') && !/get_shared/.test(r.url())) { calls++; console.log('RESP', r.url().split('rpc/')[1], r.status(), (await r.text()).slice(0, 160)); } });
await page.goto(BASE + '/c/' + TOK); await page.getByRole('button', { name: 'Send trial request' }).waitFor({ timeout: 30000 });
const F = { n: page.getByLabel('Child first name'), p: page.getByLabel('Your phone number'), o: page.getByLabel('Note for the coach') };
const tail = async () => { const t = await texts(page); const i = t.indexOf('Ask for a trial'); return i >= 0 ? t.slice(i) : t; };
const sub = async (tag, n, p, o, dbl = false) => { await F.n.fill(n); await F.p.fill(p); await F.o.fill(o); const b = page.getByRole('button', { name: 'Send trial request' }); if (await b.count() === 0) { console.log(tag, 'NO BUTTON', await tail()); return; } dbl ? await b.dblclick() : await b.click(); await page.waitForTimeout(4000); console.log(tag, 'calls', calls, '=>', await tail()); await shot(page, 'Q24-VIS', `${T}-${tag}`); };
const cases = (process.env.CASES || 'all').split(',');
if (cases.includes('all') || cases.includes('neg')) {
  await sub('10-empty', '', '', '');
  await sub('11-bad-phone', 'Ria Test', '12345', '');
  await sub('12-letters-phone', 'Ria Test', 'abcdefghij', '');
  await sub('13-email-note', 'Ria Test', '9000000124', 'Mail me at parent@example.test please');
  await sub('14-link-note', 'Ria Test', '9000000124', 'See https://example.test/x');
  await sub('15-promise-note', 'Ria Test', '9000000124', 'Guarantee she will win gold, you promise a medal');
  //await sub('16-long-name', 'R'.repeat(81), '9000000124', '');
}
if (cases.includes('all') || cases.includes('valid')) await sub('20-valid-dbl', 'Aarav Test', '+91 90000 00124', 'Prefers weekends', true);
if (cases.includes('again')) await sub('21-dup-same', 'Aarav Test', '+91 90000 00124', 'Prefers weekends');
console.log(JSON.stringify(log)); await browser.close();
