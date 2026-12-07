import { open, login, snap, body, api } from './lib.mjs';
const { browser, page } = await open(); await login(page, process.argv[2]); await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Add a child', exact: true }).first().click({ timeout: 5000 }).catch(e => console.log('click err', String(e).match(/intercepts pointer events[^\n]*/)?.[0] || String(e).slice(0, 300)));
await snap(page, 'Q43-DIAG', 'peek-' + process.argv[2]); console.log((await body(page)).slice(0, 600));
if (process.argv[3]) console.log((await api('GET', '/auth/v1/user', null, page.__token)).text.match(/"email":"[^"]*"/)?.[0]);
await browser.close();
