export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const signin=async(pw)=>{ const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('pw')); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); try{ await L.waitToday(p,40000); return {X,p,ok:true}; }catch{ return {X,p,ok:false,t:sw(await L.text(p,200))}; } };
  const open=async(p)=>{ await L.menu(p,'Settings and account'); await p.getByRole('button',{name:'Settings',exact:true}).first().click(); await p.waitForTimeout(1200); };
  const change=async(p,cur,nw)=>{ await p.getByLabel('Current password',{exact:true}).fill(cur); await p.getByLabel('New password',{exact:true}).fill(nw); await p.getByLabel('Confirm password',{exact:true}).fill(nw); await p.getByRole('button',{name:'Save password',exact:true}).click(); };
  const msg=async(p)=>sw(await L.text(p,900)).match(/(Your new password was saved[^|]*|Your current password[^|]*|This request could not finish[^|]*|Your session ended[^|]*|Choose a password[^|]*)/)?.[0]||'?';
  const U='  पानी नदी पहाड़ बादल आसमान  '; const V='lost response change maple 52';
  let cur=A.pw.pw; let s=await signin(cur); if(!s.ok){ out('signin-failed',s.t); return; }
  await open(s.p); await change(s.p,cur,U); await s.p.waitForTimeout(4000); out('cp-unicode-spaces',await msg(s.p)); await L.cshot(s.p,'cp-unicode'); A.pw.pw=U; L.saveAcct(A); cur=U;
  const t=await signin(U); out('cp-unicode-signin-new-ctx',t.ok); await L.cshot(t.p,'cp-unicode-signin'); await t.X.browser.close();
  // lost response
  let n=0; await s.p.route('**/auth/v1/user**',async r=>{ if(r.request().method()==='PUT'){ n++; if(n===1){ await r.fetch().catch(()=>{}); return r.abort('connectionreset'); } } r.continue(); });
  await change(s.p,cur,V); await s.p.waitForTimeout(5000); out('cp-lost-response',await msg(s.p)); await L.cshot(s.p,'cp-lost');
  await s.p.unroute('**/auth/v1/user**'); await change(s.p,cur,V); await s.p.waitForTimeout(5000); out('cp-retry-with-old-current',await msg(s.p)); await L.cshot(s.p,'cp-lost-retry');
  const w=await signin(V); const stored=w.ok?V:(await (async()=>{ await w.X.browser.close(); const w2=await signin(U); return w2.ok?U:'?'; })()); out('cp-which-password-works',w.ok?'new (V): the lost-response save was stored':'old (U) still works'); if(w.ok){ A.pw.pw=V; await w.X.browser.close(); } L.saveAcct(A);
  // session ended mid-save
  await s.X.browser.close(); const s2=await signin(A.pw.pw); await open(s2.p); await s2.p.route('**/auth/v1/user**',r=>r.request().method()==='PUT'?r.fulfill({status:401,contentType:'application/json',body:'{"code":"session_not_found","msg":"Session from session_id claim in JWT does not exist"}'}):r.continue());
  await change(s2.p,A.pw.pw,'session end probe maple 52'); await s2.p.waitForTimeout(5000); out('cp-session-ended-mid-save',await msg(s2.p)+' || '+sw(await L.text(s2.p,300)).slice(0,160)); await L.cshot(s2.p,'cp-session-ended'); await s2.X.browser.close();
}
