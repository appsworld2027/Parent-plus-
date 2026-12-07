export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  { const X=await newCtx([390,844]); const a=X.page; let on=true; await a.route('**/rest/v1/rpc/assistant_my_access**',r=>on?r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}):r.continue());
    await a.goto(L.BASE,{waitUntil:'networkidle'}); await a.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff2')); await a.getByLabel('Password',{exact:true}).fill(A.staff2.pw); await a.getByRole('button',{name:'Sign in',exact:true}).click(); await a.waitForTimeout(12000);
    out('as-access-fail',sw(await L.text(a,600)).slice(0,330)); await L.cshot(a,'as-access-fail'); const b=a.getByRole('button',{name:/try again|retry/i}); out('retry-btn',await b.count());
    on=false; if(await b.count()){ await b.first().click(); await a.waitForTimeout(6000); out('as-after-retry',sw(await L.text(a,400)).slice(0,200)); await L.cshot(a,'as-access-retry'); } await X.browser.close(); }
  { await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles'); await page.waitForTimeout(1500);
    await page.route('**/rest/v1/rpc/create_assistant_invite**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom stack"}'}));
    const before=await page.getByRole('checkbox').evaluateAll(es=>es.map(e=>e.getAttribute('aria-checked')||e.checked).join(','));
    await page.getByRole('button',{name:'Create invite link',exact:true}).click(); await page.waitForTimeout(3000); const t=sw(await L.text(page,2500)); const i=t.indexOf('Create invite link');
    out('invite-create-fail',t.slice(Math.max(0,i-200),i+80)+' | leakedBoom='+/boom|stack/.test(t)); const after=await page.getByRole('checkbox').evaluateAll(es=>es.map(e=>e.getAttribute('aria-checked')||e.checked).join(',')); out('choices-kept',before+' -> '+after); await L.cshot(page,'inv-create-fail'); await page.unroute('**/rest/v1/rpc/create_assistant_invite**'); }
  { const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE+'/?assistant_invite='+'0'.repeat(64),{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('su72')); await p.getByLabel('Password',{exact:true}).fill(A.su72.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(14000); out('redeem-bad-ui',sw(await L.text(p,700)).slice(0,420)); await L.cshot(p,'inv-redeem-bad'); await X.browser.close(); }
}
