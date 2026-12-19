// change password / sign out checks on account "pw" (own account for these rows)
export default async function({page,L,log,newCtx,ensure}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  const A=L.acct(); const cur=A.pw.pw; const eml=L.emailFor('pw');
  const open=async(p)=>{ await p.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(p); await L.menu(p,'Settings and account'); await p.getByRole('button',{name:'Settings',exact:true}).first().click(); await p.waitForTimeout(1500); };
  await open(page); out('settings',sw((await L.text(page,900)))); await L.cshot(page,'cp-settings');
  const f=async(p,c,n,a)=>{ await p.getByLabel('Current password',{exact:true}).fill(c); await p.getByLabel('New password',{exact:true}).fill(n); await p.getByLabel('Confirm password',{exact:true}).fill(a); };
  const save=async(p,ms=3500)=>{ await p.getByRole('button',{name:/Save password|Please wait/}).click(); await p.waitForTimeout(ms); const t=await L.text(p,2500); const m=t.match(/(Your new password was saved[^\n]*|Your current password was not accepted[^\n]*|Choose a password[^\n]*|The passwords do not match[^\n]*|Enter your password[^\n]*|This request could not finish[^\n]*|Too many attempts[^\n]*|Sign-in is not available[^\n]*)/); return m?m[0]:sw(t.slice(0,300)); };
  const eph=()=>L.newPw();
  // wrong current
  await f(page,'wrong current password xx',eph()+'aaaa',''); const n1=eph()+'zz'; await f(page,'wrong current password xx',n1,n1); out('cp-wrong-current',await save(page)); await L.cshot(page,'cp-wrong-current');
  // empty current
  await f(page,'',n1,n1); out('cp-empty-current',await save(page,1200));
  // 14 chars, mismatch
  await f(page,cur,'abcdefghijklmn','abcdefghijklmn'); out('cp-14',await save(page,1200)); await L.cshot(page,'cp-14');
  await f(page,cur,n1,n1+'x'); out('cp-mismatch',await save(page,1200)); await L.cshot(page,'cp-mismatch');
  await f(page,cur,'y'.repeat(80),'y'.repeat(80)); out('cp-over72',await save(page,1500)); await L.cshot(page,'cp-over72');
  // exactly 15 (boundary accept) -> will really change; do valid 15-char later. probes
  for(const p of ['<script>alert(1)</script>_______','\' OR 1=1 -- \' OR 1=1 --','z'.repeat(5000)]){ await f(page,cur,p,p); const r=await save(page,2500); out('cp-probe',p.slice(0,16)+' len='+p.length+' -> '+r.slice(0,150)); }
  await L.cshot(page,'cp-probe');
  // 429 forced on token check
  const rt='**/auth/v1/token?grant_type=password'; await page.route(rt,r=>r.fulfill({status:429,contentType:'application/json',body:'{"code":"over_request_rate_limit","message":"x"}'})); await f(page,cur,n1,n1); out('cp-429',await save(page,2500)); await L.cshot(page,'cp-429'); await page.unroute(rt);
  await page.route(rt,r=>r.abort('internetdisconnected')); await f(page,cur,n1,n1); out('cp-offline',await save(page,2500)); out('cp-offline-fields-kept',await page.getByLabel('New password',{exact:true}).inputValue().then(v=>v.length)); await L.cshot(page,'cp-offline'); await page.unroute(rt);
  // two-device: ctxB signed in before the change
  const B=await newCtx([390,844]); await B.page.goto(L.BASE,{waitUntil:'networkidle'}); await B.page.getByLabel('Email address',{exact:true}).fill(eml); await B.page.getByLabel('Password',{exact:true}).fill(cur); await B.page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(B.page,60000);
  let apikey=''; B.page.on('request',r=>{ const h=r.headers()['apikey']; if(h&&/auth\/v1/.test(r.url())) apikey=h; }); await B.page.reload({waitUntil:'networkidle'}); await L.waitToday(B.page,60000);
  const refreshB=async()=>B.page.evaluate(async(k)=>{ const keys=Object.keys(sessionStorage).filter(x=>/auth-token$/.test(x)||/auth-token-context/.test(x)); let rt=''; for(const kk of keys){ try{ const j=JSON.parse(sessionStorage.getItem(kk)); if(j&&j.refresh_token) rt=j.refresh_token; }catch{} } if(!rt) return 'no-refresh-token-found keys='+keys.length; const r=await fetch(location.origin==='x'?'':'https://zcgcnycnanqkbdlwojln.supabase.co/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:k,'content-type':'application/json'},body:JSON.stringify({refresh_token:rt})}); return r.status+' '+(await r.text()).slice(0,100).replace(/"access_token":"[^"]*"/,'"access_token":"<redacted>"').replace(/"refresh_token":"[^"]*"/,'"refresh_token":"<redacted>"'); },apikey);
  out('cp-B-refresh-before',(await refreshB()).slice(0,60));
  // valid change in A (also: Enter-key double submit once => single effect)
  const nw=eph(); await f(page,cur,nw,nw); const reqs=[]; page.on('request',r=>{ if(/auth\/v1\/user/.test(r.url())&&r.method()==='PUT') reqs.push(1); });
  await page.getByRole('button',{name:/Save password/}).dblclick(); await page.waitForTimeout(5000); const t=await L.text(page,2500); out('cp-valid',(t.match(/Your new password was saved[^\n]*/)||['NO SAVED MSG: '+sw(t.slice(0,200))])[0]+' PUTs='+reqs.length); await L.cshot(page,'cp-valid');
  out('cp-valid-fields-cleared',[await page.getByLabel('Current password',{exact:true}).inputValue(),await page.getByLabel('New password',{exact:true}).inputValue()].map(v=>v.length).join(','));
  A.pw.pw=nw; L.saveAcct(A);
  out('cp-A-still-signed-in',await page.getByRole('button',{name:'Sign out',exact:true}).first().isVisible().catch(()=>false));
  await page.waitForTimeout(1500); out('cp-B-refresh-after',await refreshB()); 
  await B.page.reload({waitUntil:'networkidle'}).catch(()=>{}); await B.page.waitForTimeout(3000); out('cp-B-after-reload',sw((await L.text(B.page,300)))); await L.cshot(B.page,'cp-B-after');
  // old password fails, new works (fresh ctx)
  const C=await newCtx([390,844]); const tryLogin=async(pw)=>{ await C.page.goto(L.BASE,{waitUntil:'networkidle'}); await C.page.getByLabel('Email address',{exact:true}).fill(eml); await C.page.getByLabel('Password',{exact:true}).fill(pw); await C.page.getByRole('button',{name:'Sign in',exact:true}).click(); await C.page.waitForTimeout(4000); return /Today/.test(await L.text(C.page,3000)) && await C.page.getByRole('tab',{name:'Today',exact:true}).isVisible().catch(()=>false); };
  out('cp-old-pw-works',await tryLogin(cur)); await L.cshot(C.page,'cp-old-fails'); out('cp-new-pw-works',await tryLogin(nw)); await L.cshot(C.page,'cp-new-works');
  await C.browser.close(); await B.browser.close();
  // sign out all devices dialog
  await page.getByRole('button',{name:'Sign out of all devices',exact:true}).first().click(); await page.waitForTimeout(800); out('so-all-dialog',sw((await L.text(page,1500)).slice(0,500))); await L.cshot(page,'so-all-dialog');
  await page.getByRole('button',{name:'Cancel',exact:true}).click(); await page.waitForTimeout(600); out('so-all-cancel-still-signed',await page.getByRole('button',{name:'Sign out of all devices',exact:true}).first().isVisible());
}
