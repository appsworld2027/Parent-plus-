export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Settings and account'); await page.getByRole('button',{name:'Settings',exact:true}).first().click(); await page.waitForTimeout(2500);
  const reqs=[]; page.on('request',r=>{ if(/closure/.test(r.url())&&r.method()!=='OPTIONS') reqs.push(r.method()+' '+r.url().split('/').pop()); });
  const tail=async()=>{ const t=await L.text(page,20000); const i=t.search(/Your data/); return sw(t.slice(i,i+700)); };
  await page.getByRole('button',{name:'Request account closure',exact:true}).click(); await page.waitForTimeout(1200); out('cl-step1',await tail()); out('cl-btns',(await L.btns(page)).filter(x=>/clos|Cancel|Confirm|Keep|Yes|No/i.test(x)).join(' / ')); await L.cshot(page,'cl-confirm');
  const yes=page.getByRole('button',{name:/Yes|Confirm|Request closure|Send request/i}); out('cl-confirm-btn',await yes.count());
  if(await yes.count()){ await yes.first().dblclick(); await page.waitForTimeout(3500); out('cl-after',await tail()+' reqs='+reqs.join(';')); await L.cshot(page,'cl-requested');
    out('cl-second-request-btn',await page.getByRole('button',{name:'Request account closure',exact:true}).count());
    const cancel=page.getByRole('button',{name:/Cancel/}); out('cl-cancel-count',await cancel.count()); if(await cancel.count()){ await cancel.last().click(); await page.waitForTimeout(3000); out('cl-after-cancel',await tail()); await L.cshot(page,'cl-cancelled'); out('cl-cancel-again',await page.getByRole('button',{name:/^Cancel/}).count()); } }
}
