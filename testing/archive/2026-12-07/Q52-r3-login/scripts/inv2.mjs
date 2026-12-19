export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const oh=L.hdrs(page); const ids=JSON.parse((await import('node:fs')).readFileSync(L.CRED+'ids.json','utf8'));
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles');
  const list=await page.evaluate(async({h,aid})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/list_assistant_invites',{method:'POST',headers:{apikey:h.k,Authorization:h.a,'content-type':'application/json'},body:JSON.stringify({target_academy:aid})}); return r.json(); },{h:oh,aid:ids.aid});
  out('pending',list.filter(x=>x.status==='pending').length); let n=0; for(const x of list.filter(x=>x.status==='pending').slice(0,19)){ const r=await L.rpc(page,oh,'revoke_assistant_invite',{target_invite:x.id}); if(/^2/.test(r)) n++; } out('revoked',n);
  const bx=page.getByLabel('Batch Q52 Clay Juniors',{exact:true}).nth(1); if(!(await bx.isChecked())) await bx.click(); await page.getByRole('button',{name:'Create invite link',exact:true}).click(); await page.waitForTimeout(3500);
  const t=await page.locator('body').innerText(); const i=t.search(/Invite link/); out('invite-text',sw(t.slice(i,i+400)).replace(/[0-9a-f]{40,}/g,'<hex>'));
  out('inputs',(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||'')+':'+(e.value||'').slice(0,50).replace(/[0-9a-f]{20,}/g,'<hex>')))).join(' / '));
}
