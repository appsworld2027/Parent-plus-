// Q302: a new coach with nothing yet (no class, no child, no page): each screen beside V6 with nothing; and the way each button leads.
import { test } from '@playwright/test';
import { D, PATHS, WHO, b, cut, lines, log, mail, onboard, phone, proto, remember, route, settled, visit, walk } from './q302-kit';
const E = [WHO[3], WHO[0]].map(w => ({ ...w, id: w.id, key: `empty-${w.id}` }));
for (const w of E) test(`empty ${w.id}`, async ({ browser }) => { const p0 = await phone(browser); await onboard(p0, { email: mail({ id: w.key }), name: w.name, subjects: [w.subject], gender: w.gender, week: null }); await p0.getByTestId('v6-today').waitFor(); await remember(p0, w.key); await p0.close();
  const p = await visit(browser, w.key); for (const r of Object.keys(PATHS).filter(r => !/par_|library/.test(r)).filter((_, i) => i % 2 === (w.id === 'football' ? 0 : 1))) { try { await walk(p, r); } catch (e) { log('empty', `!! ${r} ${String(e).slice(0, 100)}`); continue; }
    const v = await proto(browser, w as unknown as (typeof WHO)[number], r, 'S.sessions=[];S.kids=[];S.f.s=false;S.f.c=false;S.f.fbq=0'); await p.mouse.move(0, 0); await p.screenshot({ path: `${D}p-e${r}-${w.id}-app.png` }); await v.locator('#p1').screenshot({ path: `${D}p-e${r}-${w.id}-v6.png` }); const A = await lines(p, `[data-testid=${await route(p)}]`), V = (await lines(v, '#p1')).filter(x => !['9:41', '▂▄▆ ᯤ ▮'].includes(x)); await v.close();
    log('empty', `## ${w.id} ${r}\n  only V6: ${V.filter(x => !A.includes(x)).join(' ¦ ')}\n  only app: ${A.filter(x => !V.includes(x)).join(' ¦ ')}\n  cut ${await cut(p)}`);
    const cta = p.getByTestId(await route(p)).getByRole('button', { name: /^(Add my schedule|Add students|See my page|Back to Today|Open your page|Add a class|Open classes)$/ }).first(); if (await cta.count()) { const n = await cta.innerText(); await cta.dblclick(); await settled(p); log('empty', `  "${n}" -> ${await route(p)}`); } }
});
