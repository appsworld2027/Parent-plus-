import { open, shot, texts, controls } from './lib.mjs';
import { resolve } from 'node:path';
const P = 'file://' + resolve(process.cwd(), '../../../../docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html');
const { browser, page } = await open({ width: 1280, height: 900 });
await page.goto(P); await page.waitForTimeout(1000);
const [journey, tag, n] = [process.env.J, process.env.TAG, +(process.env.N||4)];
await page.getByText(journey, { exact: true }).first().click(); await page.waitForTimeout(600);
for (let i = 1; i <= n; i++) {
  await page.locator('#phone').screenshot({ path: `../screenshots/PROTO-${tag}--step${i}.png` }).catch(async()=>{await shot(page,'PROTO-'+tag,'step'+i)});
  const t = await page.locator('#phone').innerText().catch(()=>'');
  console.log(`--- step ${i}\n` + t.slice(0, 1500));
  const next = page.getByRole('button', { name: /Next/ }).first();
  if (await next.count()) await next.click(); else break;
  await page.waitForTimeout(500);
}
await browser.close();
