// Change password (offline + valid), other device after change / after sign-out-everywhere (forced renewal on reload), SS-04, SS-10.
import {open,shot,BASE,text,genPw,emailFor,signUp,signIn,waitToday,cons} from './lib.mjs';
import fs from 'node:fs';
const OUT=new URL('./out/login2-steps.jsonl',import.meta.url).pathname; fs.writeFileSync(OUT,'');
const R={}; const step=async(name,fn)=>{ const t0=Date.now(); try{ R[name]=await fn(); }catch(e){ R[name]={error:String(e).slice(0,300)}; } fs.appendFileSync(OUT,JSON.stringify({name,at:new Date().toISOString(),ms:Date.now()-t0,r:R[name]})+'\n'); };
const RUNL='m'+Date.now().toString(36).slice(-5); const email=emailFor('login',RUNL); let pw=genPw();
const expire=(p)=>p.evaluate(()=>{ let n=0; for(let i=0;i<sessionStorage.length;i++){ const k=sessionStorage.key(i); try{ const v=JSON.parse(sessionStorage.getItem(k)); if(v&&v.expires_at){ v.expires_at=Math.floor(Date.now()/1000)-30; sessionStorage.setItem(k,JSON.stringify(v)); n++; } }catch{} } return n; });
const renewOnReload=async(p,id,stepName)=>{ const st=[]; p.on('response',r=>{ if(/grant_type=refresh_token/.test(r.url())) st.push(r.status()); }); const n=await expire(p); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(12000); await shot(p,id,stepName); return {expiredKeys:n,refreshStatuses:st,t:(await text(p,500)).replace(/\n/g,' | '),today:await p.getByRole('tab',{name:'Today',exact:true}).count()}; };
const A=await open(); A.page.setDefaultTimeout(15000);
await step('signup',async()=>{ await signUp(A.page,email,pw); await A.page.getByLabel('Your name',{exact:true}).fill('Fictional Login Coach Two'); await A.page.getByLabel('Academy name',{exact:true}).fill('Fictional Login Academy Q38 '+RUNL); await A.page.getByRole('button',{name:'Create my workspace',exact:true}).click(); return {ok:await waitToday(A.page),email}; });
// SS-01 analogue: renewal while typing (forced by expiring the stored session and waiting for the auto-refresh tick, then by typing)
const toSettings=async(p)=>{ await p.goto(BASE,{waitUntil:'domcontentloaded'}); await waitToday(p); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1200); await p.getByText('Settings and account').first().click(); await p.waitForTimeout(2000); const s=p.getByText(/^Settings$/).first(); if(await s.count()){ await s.click().catch(()=>{}); await p.waitForTimeout(1500);} };
const fillPw=async(p,cur,np)=>{ await p.getByLabel('Current password',{exact:true}).fill(cur); await p.getByLabel('New password',{exact:true}).fill(np); await p.getByLabel('Confirm password',{exact:true}).fill(np); };
await step('cpFail',async()=>{ const p=A.page; await toSettings(p); await p.route(/auth\/v1\/(user|token)/,r=>r.abort('failed')); const np=genPw(); await fillPw(p,pw,np); await p.getByRole('button',{name:'Save password',exact:true}).click(); await p.waitForTimeout(17000); await shot(p,'login-signout-change-password-X-024','02-change-pw-network-fail'); await p.unrouteAll(); const t=await text(p,2500); const kept=await p.getByLabel('New password',{exact:true}).inputValue(); return {msg:t.match(/Use at least 15[\s\S]{0,300}/)?.[0],newKept:kept.length>0}; });
await step('cpRetry',async()=>{ const p=A.page; await p.getByRole('button',{name:'Save password',exact:true}).click(); await p.waitForTimeout(8000); const t=await text(p,2500); return {msg:t.match(/Use at least 15[\s\S]{0,300}/)?.[0]}; });
// after cpRetry the password may or may not have changed; read the result and sign in a second device with whichever works
const B=await open(); B.page.setDefaultTimeout(15000);
await step('Bsignin',async()=>{ const r=R.cpRetry?.msg||''; return {note:r.slice(0,200)}; });
fs.appendFileSync(OUT,JSON.stringify({cons})+'\n');
// valid change on A with B signed in first
const C2=await open(); C2.page.setDefaultTimeout(15000);
await step('cpOk',async()=>{ const RUN2='n'+Date.now().toString(36).slice(-5); const e2=emailFor('login',RUN2); let p2=genPw(); const p=C2.page; await signUp(p,e2,p2); await p.getByLabel('Your name',{exact:true}).fill('Fictional Login Coach Three'); await p.getByLabel('Academy name',{exact:true}).fill('Fictional Login Academy Q38 '+RUN2); await p.getByRole('button',{name:'Create my workspace',exact:true}).click(); await waitToday(p);
  await signIn(B.page,e2,p2); const bOk=await waitToday(B.page);
  await toSettings(p); const np=genPw(); await fillPw(p,p2,np); await p.getByRole('button',{name:'Save password',exact:true}).click(); await p.waitForTimeout(8000); await shot(p,'login-signout-change-password-X-011','02-changed-on-A'); const t=await text(p,2500); p2=np;
  const b=await renewOnReload(B.page,'login-signout-change-password-X-011','03-other-device-reload');
  // SO-05: sign in again on B, then Sign out of all devices on A; B reload must not renew
  await signIn(B.page,e2,p2); const bOk2=await waitToday(B.page);
  await toSettings(p); await p.getByRole('button',{name:'Sign out of all devices',exact:true}).click(); await p.waitForTimeout(1500); await shot(p,'login-signout-change-password-X-005','01-confirm-all'); const dlg=(await text(p,3000)).match(/Sign out of all devices\?[\s\S]{0,200}/)?.[0]; const btns=(await p.getByRole('button').allInnerTexts()).map(s=>s.replace(/\n/g,' ')); const cf=p.getByRole('button',{name:/^Sign out of all devices$|^Sign out everywhere$|^Sign out$/}); await cf.last().click(); await p.waitForTimeout(8000); await shot(p,'login-signout-change-password-X-005','02-after-all'); const aT=(await text(p,500)).replace(/\n/g,' | ');
  const b2=await renewOnReload(B.page,'login-signout-change-password-X-005','03-other-device-reload');
  return {email:e2,bOk,changed:t.match(/Use at least 15[\s\S]{0,250}/)?.[0],b,bOk2,dlg,btns:btns.slice(-8),aT,b2}; });
// SS-10: bad link while signed in (A)
await step('ss10',async()=>{ const p=A.page; await p.goto(BASE,{waitUntil:'domcontentloaded'}); await waitToday(p); await p.goto(BASE+'/callback?module=coach&code=bad-q38-code',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(2500); await shot(p,'login-session-stability-X-010','02-bad-link-early'); const early=await text(p,900); await p.waitForTimeout(8000); await shot(p,'login-session-stability-X-010','03-bad-link-later'); return {early:early.replace(/\n/g,' | ').slice(0,600),later:(await text(p,600)).replace(/\n/g,' | '),today:await p.getByRole('tab',{name:'Today',exact:true}).count()}; });
fs.appendFileSync(OUT,JSON.stringify({cons:cons.filter(c=>!/Failed to load resource/.test(c.text||''))})+'\n');
for(const x of [A,B,C2]) await x.browser.close();
