import {open,BASE,shot} from './lib.mjs';
const S='/tmp/claude-0/s/934626150196/scratchpad/q27/state-coach.json';
const {browser,page}=await open({state:S});
await page.goto(BASE+(process.argv[2]||''),{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await shot(page,'explore',process.argv[3]||'peek');
console.log((await page.locator('body').innerText()).slice(0,+(process.argv[4]||1500)));
await browser.close();
