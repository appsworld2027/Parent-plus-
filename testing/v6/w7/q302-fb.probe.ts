// Q302: a class of today: Feedback (Quick, Voice, Type, every chip), Review, Edit, Approve with two quick taps, Sent, what the parent reads; beside the prototype.
import { test, type Page } from '@playwright/test';
import { D, WHO, academy, b, cut, log, mail, proto, route, secure, settled, sql, walk, words } from './q302-kit';
import { classNow } from './real';
for (const w of WHO) test(`feedback ${w.id}`, async ({ browser }) => {
  const L = (x: string) => log('fb', `${w.id} ${x}`), a = academy(w); if (!process.env.AGAIN) classNow(mail(w), 20);
  const p = await secure(browser, w), toast = async () => (await p.getByTestId('v6-toast').allInnerTexts()).join('/');
  const shot = async (g: Page, n: string) => { await g.mouse.move(0, 0); await g.screenshot({ path: `${D}p-${n}-${w.id}-app.png` }); };
  const v6 = async (r: string, st: string, n: string) => { const v = await proto(browser, w, r, st); await v.locator('#p1').screenshot({ path: `${D}p-${n}-${w.id}-v6.png` }); await v.close(); };
  await walk(p, 'feedback'); const vals = () => p.locator('input,textarea').evaluateAll(e => e.map(x => `${x.getAttribute('aria-label')}=${(x as HTMLInputElement).value || '~' + (x as HTMLInputElement).placeholder}`).join(' ; '));
  L(`QUICK ${(await words(p)).slice(0, 620)} || ${await vals()}`); await shot(p, 'fbq'); await v6('feedback', '', 'fbq');
  await b(p, '🎙 Voice').click(); await p.waitForTimeout(400); L(`VOICE ${(await words(p)).slice(0, 400)}`); await shot(p, 'fbv'); await v6('feedback', "S.fb.mode='voice'", 'fbv');
  await b(p, 'Preview message').click(); await p.waitForTimeout(400); L(`voice with nothing: ${await toast()} ${await route(p)}`);
  await b(p, '⌨ Type').click(); await p.waitForTimeout(400); L(`TYPE ${(await words(p)).slice(0, 400)} || ${await vals()}`); await shot(p, 'fbt'); await v6('feedback', "S.fb.mode='type'", 'fbt');
  await b(p, 'Preview message').click(); await p.waitForTimeout(400); L(`type with nothing: ${await toast()} ${await route(p)}`);
  await b(p, '⚡ Quick').click(); const kid = w.kids[1]; await b(p, kid).click(); const chips = await p.getByTestId('v6-feedback').locator('[role=button],button').evaluateAll(e => e.map(x => (x.getAttribute('aria-label') ?? x.textContent ?? '').trim())); const from = chips.indexOf([...w.kids].sort().at(-1)!), skills = chips.slice(from + 1, chips.indexOf('Growing')); L(`skills ${skills}`);
  await b(p, skills[0]).click(); await b(p, skills[1]).click(); await b(p, skills[1]).click(); await b(p, 'Strong').click(); await b(p, 'Effort: Great').click(); await p.waitForTimeout(300); L(`chosen ${await vals()}`); await p.getByLabel('Milestone (optional)', { exact: true }).fill('Finished alone'); await shot(p, 'fbc');
  await b(p, 'Preview message').dblclick(); await settled(p); L(`REVIEW ${await route(p)} ${(await words(p)).slice(0, 700)} CUT ${await cut(p)}`); await shot(p, 'rev'); await v6('review', `S.fb.who='${kid}'`, 'rev');
  if (await route(p) === 'v6-feedback') await b(p, 'Preview message').click(); await settled(p);
  await b(p, 'Edit').click(); await settled(p); L(`after Edit: ${await vals()} pressed ${await p.locator('[aria-pressed=true]').allInnerTexts()}`); await p.reload(); await settled(p); L(`reload: ${await route(p)}`); await walk(p, 'feedback'); L(`kept after reload: ${await vals()}`);
  if (!/Finished alone/.test(await vals())) { await b(p, kid).click(); await b(p, skills[0]).click(); }
  await b(p, 'Preview message').click(); await settled(p); await b(p, 'Approve and send').dblclick(); { const s = Date.now(); while (await route(p) === 'v6-review' && Date.now() - s < 25000) await p.waitForTimeout(200); L(`send took ${Date.now() - s} ms`); } await p.waitForTimeout(1500); L(`SENT ${await route(p)} ${(await words(p)).slice(0, 500)}`); await shot(p, 'sent'); await v6('sent', 'S.nsent=1', 'sent');
  L(`rows: ${sql(`select audience, status, note from observations where academy_id='${a}'`).join(' // ')}`);
  if (await route(p) !== 'v6-sent') return; await b(p, /Parent Plus view/).click(); await settled(p); L(`PARENT ${(await words(p)).slice(0, 500)}`); await shot(p, 'paru'); await v6('par_update', '', 'paru');
  await p.goBack(); await p.waitForTimeout(600); L(`Back: ${await route(p)}`); if (await b(p, 'Back to Today').count()) await b(p, 'Back to Today').dblclick(); await settled(p); L(`then ${await route(p)}; browser Back: ${await p.goBack().then(async () => { await p.waitForTimeout(500); return p.url().startsWith('https') ? route(p) : 'left the app'; })}`);
});
