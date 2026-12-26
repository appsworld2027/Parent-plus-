// P303 A: rules 44 and 46 in the shared files themselves. Files are only made for an https page, so the same local app is served under a made-up https address.
import { test } from '@playwright/test';
import { b, check, kit, make, menu, OUT, PASS, phone, shot, sql, today, words } from './a-kit';
import { publishPage } from '../w7/real';
test('files', async ({ browser }) => {
  const s = make('afi', `w={}
for t,x,g in (('df','drawing','F'),('fn','football',None)):
  o=coach('afi'+t,'Rohan Sen',(x,),g); b=batch(o,'Beginners',150000); weekly(o,b,[1,3],at='15:00')
  must(o.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='Patient xylophone lessons',p_age_group='6 to 10',p_area='Indiranagar',p_price_note='Rs 1500 a month'))
  must(o.rpc('save_coach_page_v2',p={'activity':'Xylophone art','about':'Patient xylophone lessons','age_group':'6 to 10','area':'Indiranagar','price_note':'Rs 1500 a month','experience':'Twenty years xylophone','qualifications':'','philosophy':'','teaching_modes':['home'],'programmes':[],'contact_channels':[]}))
  w[t]=o
out(OUT,**w)`);
  for (const k of ['df', 'fn']) {
    const p = await phone(browser, { baseURL: 'https://coach.example.test', acceptDownloads: true }); await p.context().route('https://coach.example.test/**', async r => { const u = new URL(r.request().url()); await r.fulfill({ response: await p.context().request.get('http://127.0.0.1:18092' + u.pathname + u.search) }); });
    await p.context().route('https://127.0.0.1:54322/**', async r => { try { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }); } catch { /* the test ended */ } });
    await p.goto('/'); await b(p, 'I already have an account').click(); await p.getByLabel('Email', { exact: true }).fill(s[k].email); await p.getByLabel('Password', { exact: true }).fill(PASS); await b(p, 'Sign in').click(); await today(p);
    await menu(p, 'Your page'); await publishPage(p); await p.getByText(/^Live · /).waitFor(); await p.waitForTimeout(500);
    for (const [n, x] of [['card', /Digital card/], ['poster', /Poster/], ['wa', /WhatsApp/], ['brochure', /Brochure/]] as const) { await kit(p, x); await shot(p, `F-${k}-${n}`); const got: string[] = []; p.on('download', d => { const f = `${OUT}/file-${k}-${d.suggestedFilename()}`; got.push(f); void d.saveAs(f); }); await b(p, 'Share').first().click(); await p.waitForTimeout(3500); check(`files ${k} ${n}`, got.length > 0, [got, (await words(p)).slice(-120)]); p.removeAllListeners('download'); }
    await p.context().close(); }
  void sql;
});
