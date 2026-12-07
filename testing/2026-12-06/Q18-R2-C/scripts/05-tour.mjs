// Parent tour: dump Home text for a parent and capture its token for API probes.
import { open, snap, save, body, login } from './lib.mjs';
const who = process.argv[2];
const { browser, page, diag } = await open();
await login(page, who); await page.waitForTimeout(4000);
const t = await page.locator('body').innerText();
console.log(t.slice(0, 6000));
await snap(page, 'Q43-TOUR', `${who}-home`, true);
save(`tour-${who}.json`, { text: t, diag });
await browser.close();
