import { BASE, launch, shot, text, log, signin, save, btn } from './lib.mjs';
const size = process.argv[2] === 'desk' ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const tag = process.argv[2] === 'desk' ? 'desk' : 'phone';
const only = process.argv[3] ? process.argv[3].split(',') : null;
const { browser, page } = await launch(size);
await signin(page, 'qa-q20-r1-coach@example.test');
const names = only || ['Families','Workshops','My Teaching Path','Child cards','My Class Page','My Week','Packs, terms, camps','Reports','Messages and announcements','Trials','Profile and verification','Listing','Staff and roles','Support and safety','Settings and account'];
const M = {};
for (const n of names) {
  try {
    await page.getByRole('tab', { name: /Today/ }).click(); await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(900);
    const t = Date.now();
    await page.getByText(n, { exact: true }).first().click();
    // wait until no "Loading" text or 12 s
    for (let i = 0; i < 24; i++) { const tx = await text(page); if (!/Loading|Checking…/.test(tx)) break; await page.waitForTimeout(500); }
    log.timings.push({ step: 'screen ' + n, ms: Date.now() - t });
    const slug = n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    M[n] = { text: await text(page), shot: await shot(page, `Q20-SCR-${slug}--${tag}`) };
    await page.screenshot({ path: `../screenshots/Q20-SCR-${slug}--${tag}-full.png`, fullPage: true });
  } catch (e) { M[n] = { error: String(e).split('\n')[0] }; }
  console.log('### ' + n + ' ' + (M[n].error || M[n].text.replace(/^.*?☰ \| /, '').slice(0, 2500)));
}
save(`deep-${tag}${only ? '-' + only.length : ''}.json`, { M, log });
await browser.close();
