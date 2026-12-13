import { chromium } from '../../../../../node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs = []; const reqs = [];
pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
pg.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) reqs.push(r.url()); });
await pg.goto(new URL('../coach-plus-prototype-v4plus.html', import.meta.url).href);
await pg.screenshot({ path: '/home/claude/proto/shots/00-initial.png' });
const routes = await pg.$$eval('#index button', bs => bs.map(b => b.dataset.go));
const stages = await pg.$$eval('#stages button', bs => bs.map(b => b.dataset.stage));
let screens = 0, broken = [];
for (let p = 0; p < 6; p++) {
  await pg.selectOption('#persona', String(p));
  for (const st of stages) {
    await pg.click(`#stages button[data-stage="${st}"]`);
    for (const r of routes) {
      await pg.evaluate(r => document.querySelector(`#index button[data-go="${r}"]`).click(), r);
      screens++;
      const t = await pg.textContent('#right');
      if (/Something went wrong|undefined|NaN|\[object Object\]|twice times|\b1 (classes|batches|hours|students)\b/.test(t)) broken.push(`${p}/${st}/${r}: ${(t.match(/.{0,40}(Something went wrong|undefined|NaN|\[object Object\]).{0,40}/)||[''])[0]}`);
    }
  }
}
console.log('screens rendered', screens, 'console errors', errs.length, 'external requests', reqs.length);
console.log([...new Set(errs)].slice(0, 10).join('\n'));
console.log([...new Set(broken)].slice(0, 25).join('\n'));
await b.close();
