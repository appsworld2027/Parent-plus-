import { BASE, launch, shot, text, log, signin, save } from './lib.mjs';
const size = process.argv[2] === 'desk' ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const tag = process.argv[2] === 'desk' ? 'desk' : 'phone';
const { browser, page } = await launch(size);
await signin(page, 'qa-q20-r1-coach@example.test');
const names = ['Families','Workshops','All coach journeys','My Teaching Path','Child cards','My Class Page','Waitlist and seats','My Week','Packs, terms, camps','Quick start','Reports','Messages and announcements','Updates','Trials','Batches','Profile and verification','Listing','Staff and roles','Support and safety','Settings and account','Activity history'];
const M = {};
for (const n of names) {
  try {
  await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(1000);
  const t = Date.now();
  await page.getByText(n, { exact: true }).first().click();
  await page.waitForTimeout(2500);
  log.timings.push({ step: 'menu ' + n, ms: Date.now() - t });
  const sel = await page.getByRole('tab', { selected: true }).allInnerTexts().catch(() => []);
  M[n] = { selectedTab: sel.join('/').replace(/\n/g, ' '), text: (await text(page)).slice(0, 1400) };
  const slug = n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  await shot(page, `Q20-EXP-menu-${slug}--${tag}`);
  } catch (e) { M[n] = { error: String(e).slice(0, 200), text: (await text(page)).slice(0, 600) }; }
}
save(`menu-${tag}.json`, { M, log });
for (const [k, v] of Object.entries(M)) console.log('### ' + k + ' [' + v.selectedTab + '] ' + (v.error||'')+v.text.replace(/^.*?☰ \| /, '').slice(0, 500));
await browser.close();
