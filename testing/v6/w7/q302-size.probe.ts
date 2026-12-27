// Q302: every screen at 320 and 430 wide in Small, Medium and Large: words cut, clipped or over each other; page wider than the phone.
import { test } from '@playwright/test';
import { D, PATHS, WHO, cut, log, mail, secure, sql, walk } from './q302-kit';
const RUNS = [[0, 'S', 320], [1, 'L', 320], [2, 'L', 430], [3, 'M', 320], [0, 'S', 430], [1, 'M', 430], [2, 'L', 320], [3, 'L', 390], [0, 'L', 320], [3, 'L', 320]] as const, pick = process.env.RUNS?.split(',').map(Number) ?? [0, 1, 2, 3];
for (const n of pick) for (const half of [0, 1]) test(`run ${n} part ${half}`, async ({ browser }) => {
  const [i, size, width] = RUNS[n], w = WHO[i]; sql(`insert into coach_look(user_id,size_id) select id,'size:${size}' from auth.users where email='${mail(w)}' on conflict(user_id) do update set size_id=excluded.size_id`);
  const p = await secure(browser, w, { viewport: { width, height: 812 } }), all = Object.keys(PATHS).filter(r => !['library', 'par_open', 'par_faq', 'par_enq'].includes(r));
  for (const r of all.filter((_, k) => k % 2 === half)) { try { await walk(p, r); } catch (e) { log('size', `!! ${n} ${r} ${String(e).slice(0, 120)}`); continue; }
    const c = await cut(p), wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); await p.screenshot({ path: `${D}s-${w.id}-${size}${width}-${r}.png` }); if (c.length || wide) log('size', `${w.id} ${size} ${width} ${r}: ${c.join(' ¦ ')} ${wide ? 'WIDE' : ''}`); else log('sizeok', `${size} ${width} ${r}`); }
});
