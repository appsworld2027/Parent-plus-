// P303, second retest of QA-DEF-14401: the shared picture files themselves (visiting card, poster, WhatsApp picture, brochure) with the coach's own answer and with the box left empty. Read by eye.
import { test } from '@playwright/test';
import { b, check, kit, make, menu, OUT, PASS, phone, shot, sql, today, words } from './a-kit';
import { publishPage } from '../w7/real';
test('files', async ({ browser }) => {
  const s = make('efi', `w={}
for t,x,g,c in (('own','football','M','Rohan Sir'),('blank','drawing','F','Rohan')):
  o=coach('efi'+t,'Rohan Sen',(x,),g,'Star Studio'); b=batch(o,'Beginners',150000); weekly(o,b,[1,3],at='15:00'); sql(f"update coach_profile set call_name='{c}' where user_id='{o.id}'")
  must(o.rpc('ensure_coach_page_draft',p_activity='Football',p_about='Patient football lessons for children',p_age_group='6 to 10',p_area='Indiranagar',p_price_note='')); w[t]=o
out(OUT,**w)`);
  for (const k of (process.env.FILES ?? 'own,blank').split(',')) {
    const p = await phone(browser, { baseURL: 'https://coach.example.test', acceptDownloads: true }); await p.context().route('https://coach.example.test/**', async r => { const u = new URL(r.request().url()); await r.fulfill({ response: await p.context().request.get('http://127.0.0.1:18092' + u.pathname + u.search) }); });
    await p.context().route('https://127.0.0.1:54322/**', async r => { try { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }); } catch { /* the test ended */ } });
    await p.goto('/'); await b(p, 'I already have an account').click(); await p.getByLabel('Email', { exact: true }).fill(s[k].email); await p.getByLabel('Password', { exact: true }).fill(PASS); await b(p, 'Sign in').click(); await today(p);
    await menu(p, 'Your page'); await publishPage(p); await p.getByText(/^Live · /).waitFor(); await p.waitForTimeout(500);
    for (const [n, x] of [['card', /Digital card/], ['poster', /Poster/], ['wa', /WhatsApp/], ['brochure', /Brochure/]] as const) { await kit(p, x); await shot(p, `EF-${k}-${n}`); const got: string[] = []; p.on('download', d => { const f = `${OUT}/file-${k}-${d.suggestedFilename()}`; got.push(f); void d.saveAs(f); }); await b(p, 'Share').first().click(); await p.waitForTimeout(3500); check(`files ${k} ${n}`, got.length > 0, [got, (await words(p)).slice(-120)]); p.removeAllListeners('download'); }
    await p.context().close(); }
  void sql;
});
