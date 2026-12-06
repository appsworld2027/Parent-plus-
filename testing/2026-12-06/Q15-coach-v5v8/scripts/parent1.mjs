import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const res = {}; const b = await launch(); const q = await page(b);
await signIn(q, 'parent'); await q.waitForTimeout(6000);
for (const tab of ['Home', 'Week', 'Together', 'Explore']) { await q.getByRole('tab', { name: new RegExp(tab) }).last().click(); await q.waitForTimeout(3000); const t = await text(q); res[tab] = t.split('\n').filter(l => /workshop|camp|cancel|venue|fee|invoice|pay|upi|₹|receipt|told/i.test(l)).slice(0, 12); await shot(q, 'coach-w5-tutor-extras-Q7-013', 'parent-' + tab.toLowerCase(), { full: true }); }
res.bell = await q.getByRole('button', { name: /notification|bell|🔔/i }).count();
fs.writeFileSync(RUN + '/diagnostics/parent1.json', JSON.stringify({ res, diag: q.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
