import { launch, page, signIn, text, shot } from './lib.mjs';
const b = await launch(); const p = await page(b);
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(4000);
const t = await text(p); console.log(t.slice(t.indexOf('Owner'), t.indexOf('Owner') + 900));
console.log((await p.getByRole('button').allInnerTexts()).join(' | '));
await b.close();
