import { launch, shot, text, log, signin, save } from './lib.mjs';
const size = process.argv[2] === 'desk' ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const tag = process.argv[2] === 'desk' ? 'desk' : 'phone';
const { browser, page } = await launch(size);
await signin(page, 'qa-q20-r1-coach@example.test');
const S = {};
for (const tab of ['Today', 'Schedule', 'Post', 'Students', 'Fees']) {
  const t = Date.now();
  await page.getByRole('tab', { name: new RegExp(tab) }).click();
  await page.waitForTimeout(2500);
  log.timings.push({ step: 'tab ' + tab, ms: Date.now() - t });
  S['tab-' + tab] = await text(page);
  await shot(page, `Q20-EXP-tab-${tab}--${tag}`);
}
await page.getByRole('tab', { name: /Today/ }).click();
await page.waitForTimeout(1000);
await page.getByRole('button', { name: 'Open support and diagnostics' }).click();
await page.waitForTimeout(1500);
S.menu = await text(page);
await shot(page, `Q20-EXP-menu--${tag}`);
await page.screenshot({ path: `../screenshots/Q20-EXP-menu--${tag}-full.png`, fullPage: true });
const entries = await page.getByRole('button').allInnerTexts();
S.menuButtons = entries;
save(`explore-${tag}.json`, { S, log });
console.log(JSON.stringify(S, null, 1).slice(0, 9000));
await browser.close();
