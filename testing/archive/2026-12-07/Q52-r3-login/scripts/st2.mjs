export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  // assistant (staff) session open BEFORE removal
  const X=await newCtx([390,844]); const a=X.page; const h=L.hdrs(a); await a.goto(L.BASE,{waitUntil:'networkidle'}); await a.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff')); await a.getByLabel('Password',{exact:true}).fill(A.staff.pw); await a.getByRole('button',{name:'Sign in',exact:true}).click(); await a.getByText(/You can mark attendance for/).waitFor({timeout:60000}); await a.waitForTimeout(1500);
  const win=()=>({from_ts:new Date().toISOString(),to_ts:new Date(Date.now()+864e5*2).toISOString()});
  out('before-remove-classes',(await L.rpc(a,h,'assistant_classes',win())).slice(0,120));
  // owner removes
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles'); await page.waitForTimeout(1500);
  const rm=page.getByRole('button',{name:/Remove qa-r3-q52-staff@example.test/}); out('remove-btn',await rm.count()); await rm.first().click(); await page.waitForTimeout(800); await L.cshot(page,'st2-confirm');
  const yes=page.getByRole('button',{name:/Yes, remove/}); out('yes-btn',await yes.count()); await yes.first().click(); await page.waitForTimeout(3500);
  const t=sw(await L.text(page,1500)); out('owner-list-after',t.slice(t.indexOf('qa-r3'),t.indexOf('qa-r3')+200)); await L.cshot(page,'st2-removed');
  out('after-remove-my-access',(await L.rpc(a,h,'assistant_my_access',{})).slice(0,160));
  out('after-remove-classes',(await L.rpc(a,h,'assistant_classes',win())).slice(0,160));
  out('after-remove-roster',(await L.rpc(a,h,'assistant_class_roster',{target_session:'a100f7be-f529-41aa-b24c-7226a9a10140'})).slice(0,160));
  await a.reload({waitUntil:'networkidle'}); await a.waitForTimeout(5000); out('assistant-ui-after-reload',sw(await L.text(a,400)).slice(0,260)); await L.cshot(a,'st2-assistant-after');
  await X.browser.close();
}
