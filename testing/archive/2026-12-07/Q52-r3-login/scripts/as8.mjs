export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles'); await page.waitForTimeout(1500);
  const cb=page.getByRole('checkbox'); out('checkbox-count',await cb.count()); await cb.nth(1).click(); await page.waitForTimeout(300);
  const st=async()=>cb.evaluateAll(es=>es.map(e=>e.getAttribute('aria-checked')||String(e.checked)).join(','));
  const before=await st(); await page.route('**/rest/v1/rpc/create_assistant_invite**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom stack"}'}));
  await page.getByRole('button',{name:'Create invite link',exact:true}).click(); await page.waitForTimeout(3000); const t=sw(await L.text(page,2500)); const i=t.indexOf('Create invite link');
  out('invite-create-fail',t.slice(Math.max(0,i-160),i+60)+' | leakedBoom='+/boom|stack/.test(t)); out('choices',before+' -> '+await st()); await L.cshot(page,'inv-create-fail2'); await page.unroute('**/rest/v1/rpc/create_assistant_invite**');
}
