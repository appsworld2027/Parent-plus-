// Q302 look: every screen of the coach on real services beside the untouched prototype: a pair of pictures and the words of both.
import { test } from '@playwright/test';
import { D, PATHS, WHO, cut, lines, log, phone, proto, route, settled, visit, walk } from './q302-kit';
const only = process.env.R?.split(','), tag = process.env.TAG ?? 'a', who = process.env.WHO?.split(',') ?? WHO.map(w => w.id); void phone; void settled;
const STATE: Record<string, string> = { page: process.env.PUB ? 'S.f.pub=true' : '', feedback: 'S.fb.topic=""' };
for (const w of WHO.filter(x => who.includes(x.id))) test(`look ${w.id}`, async ({ browser }) => {
  const p = await visit(browser, w.id), errs: string[] = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 90)}`); });
  for (const r of only ?? Object.keys(PATHS)) {
    try { await walk(p, r); } catch (e) { log(`look-${tag}`, `!! ${w.id} ${r} ${String(e).slice(0, 200)}`); await p.screenshot({ path: `${D}${tag}-${r}-${w.id}-app.png` }); continue; }
    const at = await route(p), root = `[data-testid=${at}]`; await p.mouse.move(0, 0); await p.screenshot({ path: `${D}${tag}-${r}-${w.id}-app.png` });
    const v = await proto(browser, w, r, STATE[r] ?? ''); await v.locator('#p1').screenshot({ path: `${D}${tag}-${r}-${w.id}-v6.png` });
    const A = await lines(p, root), V = (await lines(v, '#p1')).filter(x => !['9:41', '▂▄▆ ᯤ ▮'].includes(x)); await v.close();
    log(`look-${tag}`, `## ${w.id} ${r} [${at}]\n  only V6: ${V.filter(x => !A.includes(x)).join(' ¦ ')}\n  only app: ${A.filter(x => !V.includes(x)).join(' ¦ ')}\n  cut: ${(await cut(p)).join(' ¦ ')}${errs.length ? `\n  errors: ${[...new Set(errs.splice(0))].join(' ¦ ')}` : ''}`);
  }
});
