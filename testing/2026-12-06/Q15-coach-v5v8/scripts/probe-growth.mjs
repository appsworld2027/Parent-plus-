import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, EXPLORE } from './lib.mjs';
const out = {}; const b = await launch(); const p = await page(b);
const menu = async (row) => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await p.getByRole('button', { name: row, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
for (const r of ['Staff and roles', 'My Class Page', 'Profile and verification', 'Listing', 'Trials', 'My Week', 'Reports', 'Settings and account']) {
  await menu(r);
  out[r] = { inputs: await p.locator('input,textarea,select').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.getAttribute('placeholder')) + ':' + e.tagName)), buttons: await p.getByRole('button').allInnerTexts(), checkboxes: await p.getByRole('checkbox').evaluateAll(es => es.map(e => e.getAttribute('aria-label'))) };
  await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).waitFor();
}
fs.writeFileSync(EXPLORE + '/growth-controls.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 0));
await b.close();
