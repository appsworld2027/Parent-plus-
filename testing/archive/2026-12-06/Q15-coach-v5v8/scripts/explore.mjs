import fs from 'node:fs'; import path from 'node:path';
import { launch, page, signIn, shot, EXPLORE, text, log } from './lib.mjs';
const vp = process.argv[2] === 'desktop' ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const tag = process.argv[2] === 'desktop' ? '1280' : '390';
const b = await launch(); const p = await page(b, vp);
const tSign = await signIn(p, 'coach');
await p.getByRole('tab', { name: 'Students' }).waitFor({ timeout: 30000 });
const out = { signInMs: tSign, screens: [] };
const rows = ['Families','Workshops','All coach journeys','My Teaching Path','Child cards','My Class Page','Waitlist and seats','My Week','Packs, terms, camps','Quick start','Reports','Messages and announcements','Updates','Trials','Batches','Profile and verification','Listing','Staff and roles','Support and safety','Settings and account','Activity history'];
for (const r of rows) {
  try {
    await p.goto(p.url().split('#')[0], { waitUntil: 'domcontentloaded' }).catch(()=>{});
    await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).waitFor({ timeout: 30000 });
    await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
    await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor({ timeout: 20000 });
    const before = p.diag.requests; const t0 = Date.now();
    await p.getByRole('button', { name: r, exact: true }).first().click({ timeout: 8000 });
    await p.waitForLoadState('networkidle', { timeout: 15000 }).catch(()=>{});
    await p.waitForTimeout(1200);
    const ms = Date.now() - t0;
    const slug = r.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    await shot(p, `Q15-EXP-${slug}`, tag, { dir: EXPLORE, full: true });
    const headings = await p.getByRole('heading').allInnerTexts();
    const body = (await text(p)).slice(0, 2500);
    out.screens.push({ row: r, ms, requests: p.diag.requests - before, headings, body });
    console.log('##', r, ms + 'ms', JSON.stringify(headings).slice(0,200));
  } catch (e) { console.log('ERR', r, e.message.split('\n')[0]); out.screens.push({ row: r, error: e.message.split('\n')[0] }); }
}
out.diag = p.diag;
fs.writeFileSync(path.join(EXPLORE, `explore-${tag}.json`), JSON.stringify(out, null, 2));
await b.close();
