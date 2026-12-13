import { chromium } from '../../../../../node_modules/playwright/index.mjs';
import AxeBuilder from '../../../../../node_modules/@axe-core/playwright/dist/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const pg = await ctx.newPage(); await pg.emulateMedia({ reducedMotion: 'reduce' });
await pg.goto(new URL('../coach-plus-prototype-v4plus.html', import.meta.url).href);
for (const [p,st,r] of [[0,'first','plan'],[3,'published','public'],[1,'regular','settings'],[2,'after','faq']]) {
  await pg.selectOption('#persona', String(p)); await pg.click(`#stages button[data-stage="${st}"]`);
  await pg.evaluate(r => document.querySelector(`#index button[data-go="${r}"]`).click(), r);
  const res = await new AxeBuilder({ page: pg }).withTags(['wcag2a','wcag2aa']).analyze();
  console.log(st, r, res.violations.map(v => `${v.id}(${v.nodes.length}): ${v.nodes[0].target} ${v.nodes[0].failureSummary?.slice(0,120)}`).join(' | ') || 'clean');
}
await b.close();
