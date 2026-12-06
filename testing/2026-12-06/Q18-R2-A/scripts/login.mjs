// Login, session, sign-out and change-password journeys on a fresh in-process account (password never written).
import {open,shot,dump,BASE,text,log,genPw,emailFor,signUp,signIn,waitToday,net,cons} from './lib.mjs';
import fs from 'node:fs';
const cfg=JSON.parse(fs.readFileSync(new URL('../../../../config/public-client.json',import.meta.url)));
const R={}; const step=async(name,fn)=>{ try{ R[name]=await fn(); log('OK',name,JSON.stringify(R[name]).slice(0,700)); }catch(e){ R[name]={error:String(e).slice(0,300)}; log('ERR',name,String(e).slice(0,300)); } };
const api=(path,body,token)=>fetch(cfg.supabaseUrl+path,{method:'POST',headers:{apikey:cfg.supabasePublishableKey,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}).then(async r=>({status:r.status,body:(await r.text()).slice(0,200)}));
const RUNL='l'+Date.now().toString(36).slice(-5); const email=emailFor('login',RUNL); let pw=genPw();
const A=await open();
await step('signup',async()=>{ const t=Date.now(); await signUp(A.page,email,pw); await A.page.getByLabel('Your name',{exact:true}).fill('Fictional Login Coach'); await A.page.getByLabel('Academy name',{exact:true}).fill('Fictional Login Academy Q38 '+RUNL); await A.page.getByRole('button',{name:'Create my workspace',exact:true}).click(); const ok=await waitToday(A.page); return {ok,ms:Date.now()-t,email}; });
// SU-12: 14-char password straight to the service
await step('su12',async()=>api('/auth/v1/signup',{email:emailFor('su12',RUNL),password:'Abcdefghijk1!z'}));
await step('su12b_common',async()=>api('/auth/v1/signup',{email:emailFor('su10',RUNL),password:'passwordpassword'}));
// SS-01: token renewal with a half-filled form
await step('ss01',async()=>{ const p=A.page; await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(2500);
  const box=p.getByRole('textbox').filter({hasText:''}).last(); const ta=p.locator('textarea').first(); await ta.fill('Q38 half-typed note for renewal'); await shot(p,'login-session-stability-X-001','01-before-renewal');
  let refreshed=0; p.on('request',r=>{ if(/auth\/v1\/token\?grant_type=refresh_token/.test(r.url())) refreshed++; });
  let opening=false; const iv=setInterval(async()=>{ try{ if(/Opening your workspace/.test(await p.locator('body').innerText())) opening=true; }catch{} },500);
  await p.evaluate(()=>{ for(let i=0;i<sessionStorage.length;i++){ const k=sessionStorage.key(i); try{ const v=JSON.parse(sessionStorage.getItem(k)); if(v&&v.expires_at){ v.expires_at=Math.floor(Date.now()/1000)+20; sessionStorage.setItem(k,JSON.stringify(v)); } }catch{} } });
  for(let i=0;i<20 && !refreshed;i++) await p.waitForTimeout(3000);
  await p.waitForTimeout(3000); clearInterval(iv);
  const val=await ta.inputValue(); await shot(p,'login-session-stability-X-001','02-after-renewal');
  return {refreshed,opening,val}; });
// SS-02: dialog stays open across renewal (menu sheet / confirm dialog)
await step('ss02',async()=>{ const p=A.page; await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(2000);
  await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1500);
  let refreshed=0; p.on('request',r=>{ if(/grant_type=refresh_token/.test(r.url())) refreshed++; });
  await p.evaluate(()=>{ for(let i=0;i<sessionStorage.length;i++){ const k=sessionStorage.key(i); try{ const v=JSON.parse(sessionStorage.getItem(k)); if(v&&v.expires_at){ v.expires_at=Math.floor(Date.now()/1000)+20; sessionStorage.setItem(k,JSON.stringify(v)); } }catch{} } });
  for(let i=0;i<20 && !refreshed;i++) await p.waitForTimeout(3000); await p.waitForTimeout(2000);
  await shot(p,'login-session-stability-X-002','01-menu-after-renewal'); const t=await text(p,400); return {refreshed,menuStillOpen:/Families|My Week|Workshops/.test(t)}; });
// SS-10: bad email link while signed in (same tab)
await step('ss10',async()=>{ const p=A.page; await p.goto(BASE+'/callback?module=coach&code=bad-q38-code',{waitUntil:'networkidle'}); await p.waitForTimeout(6000); await shot(p,'login-session-stability-X-010','01-bad-link'); const t=await text(p,1200); const signedIn=await p.getByRole('tab',{name:'Today',exact:true}).count(); return {t:t.slice(0,600),signedIn}; });
// Account settings screen
const toSettings=async(p)=>{ await p.goto(BASE,{waitUntil:'networkidle'}); await waitToday(p); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1200); await p.getByText('Settings and account',{exact:false}).first().click(); await p.waitForTimeout(2000); const s=p.getByText(/^Settings$/).first(); if(await s.count()) { await s.click().catch(()=>{}); await p.waitForTimeout(1500);} };
await step('settings',async()=>{ await toSettings(A.page); await shot(A.page,'login-signout-change-password-X-027','01-settings'); return (await text(A.page,2500)); });
// Change password with the network failing (X-024)
await step('cpFail',async()=>{ const p=A.page; await p.route(/auth\/v1\/user/,r=>r.abort('failed')); const np=genPw();
  const f=p.getByLabel(/New password/i); const n=await f.count(); if(n>=1) await f.first().fill(np); const c=p.getByLabel(/Confirm/i); if(await c.count()) await c.first().fill(np);
  const btns=await p.getByRole('button').allInnerTexts(); const b=p.getByRole('button',{name:/Change password|Save (new )?password/i}).first(); await b.click(); await p.waitForTimeout(6000);
  await shot(p,'login-signout-change-password-X-024','01-change-pw-offline'); await p.unrouteAll(); const t=await text(p,2500); return {btns:btns.join(';').slice(0,400),t:t.match(/Change password[\s\S]{0,500}/)?.[0]}; });
// B = second device signed in with the current password
const B=await open();
await step('Bsignin',async()=>{ await signIn(B.page,email,pw); return await waitToday(B.page); });
// Change password on A (valid) -> SO-11 B cannot renew
await step('cpOk',async()=>{ const p=A.page; await toSettings(p); const np=genPw(); const f=p.getByLabel(/New password/i); await f.first().fill(np); const c=p.getByLabel(/Confirm/i); if(await c.count()) await c.first().fill(np);
  await p.getByRole('button',{name:/Change password|Save (new )?password/i}).first().click(); await p.waitForTimeout(7000); pw=np; await shot(p,'login-signout-change-password-X-011','01-changed-on-A'); return (await text(p,2500)).match(/Change password[\s\S]{0,400}/)?.[0]; });
await step('so11',async()=>{ const p=B.page; let st=[]; p.on('response',r=>{ if(/grant_type=refresh_token/.test(r.url())) st.push(r.status()); });
  await p.evaluate(()=>{ for(let i=0;i<sessionStorage.length;i++){ const k=sessionStorage.key(i); try{ const v=JSON.parse(sessionStorage.getItem(k)); if(v&&v.expires_at){ v.expires_at=Math.floor(Date.now()/1000)+20; sessionStorage.setItem(k,JSON.stringify(v)); } }catch{} } });
  for(let i=0;i<20 && !st.length;i++) await p.waitForTimeout(3000); await p.waitForTimeout(4000);
  await shot(p,'login-session-stability-X-004','01-B-after-renew-refused'); const t=await text(p,600); return {st,t}; });
// SO-01: sign out on A, Back, reload
await step('so01',async()=>{ const p=A.page; await p.goto(BASE,{waitUntil:'networkidle'}); await waitToday(p); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1000);
  const so=p.getByText(/^Sign out$/).first(); if(!(await so.count())) { await p.getByText('Settings and account').first().click(); await p.waitForTimeout(1500); }
  await p.getByRole('button',{name:/^Sign out$/}).first().click(); await p.waitForTimeout(1500); const cf=p.getByRole('button',{name:/^Sign out$/}); if(await cf.count()) await cf.last().click().catch(()=>{}); await p.waitForTimeout(4000);
  await shot(p,'login-signout-change-password-X-001','01-signed-out'); await p.goBack().catch(()=>{}); await p.waitForTimeout(3000); await shot(p,'login-signout-change-password-X-001','02-after-back'); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(4000); await shot(p,'login-signout-change-password-X-001','03-after-reload');
  const store=await p.evaluate(()=>({ss:Object.keys(sessionStorage).filter(k=>/auth-token(?!.*verifier)/.test(k)&&!/code-verifier/.test(k)),ls:Object.keys(localStorage).filter(k=>/auth-token/.test(k)&&!/code-verifier/.test(k))}));
  return {store,t:(await text(p,400)),today:await p.getByRole('tab',{name:'Today',exact:true}).count()}; });
// SI: sign-in failure paths on A (signed out)
await step('signinFail',async()=>{ const p=A.page; await p.route(/auth\/v1\/token/,r=>r.abort('failed')); await signIn(p,email,pw); await p.waitForTimeout(17000); await shot(p,'login-signin-verification-X-032','01-signin-network-fail'); await p.unrouteAll(); return (await text(p,900)); });
await step('wrongPw',async()=>{ const p=A.page; await signIn(p,email,'Wrong-password-q38-xx'); await p.waitForTimeout(5000); await shot(p,'login-signin-verification-X-007','01-wrong-pw'); return (await text(p,900)).match(/Check your[\s\S]{0,120}|Too many[\s\S]{0,100}/)?.[0]; });
await step('burst',async()=>{ const st={}; for(let i=0;i<12;i++){ const r=await api('/auth/v1/token?grant_type=password',{email,password:'Wrong-password-q38-'+i}); st[r.status]=(st[r.status]||0)+1; } const p=A.page; await signIn(p,email,pw); await p.waitForTimeout(8000); await shot(p,'login-signin-verification-X-007','02-after-12-wrong-then-right'); return {st,today:await p.getByRole('tab',{name:'Today',exact:true}).count()}; });
// Recovery failure
await step('recoverFail',async()=>{ const p=B.page; await p.goto(BASE,{waitUntil:'networkidle'}); await p.waitForTimeout(2000); const fp=p.getByText(/Forgot password/).first(); if(!(await fp.count())) return 'no forgot link (B signed in?) '+(await text(p,200)); await fp.click(); await p.waitForTimeout(1500); await p.route(/auth\/v1\/recover/,r=>r.abort('failed')); await p.getByLabel('Email address',{exact:true}).fill(email); await p.getByRole('button',{name:/Send|reset|recovery/i}).first().click(); await p.waitForTimeout(17000); await shot(p,'login-recovery-X-031','01-recover-network-fail'); await p.unrouteAll(); return (await text(p,900)); });
// SU-07 paste over-long password; SU-10 common password in the app; sign-up network failure
const C=await open();
await step('su07',async()=>{ const p=C.page; await p.goto(BASE,{waitUntil:'networkidle'}); await p.getByText('Sign up as a Coach').click().catch(()=>p.getByRole('button',{name:'Create an account'}).click()); await p.waitForTimeout(1200); const long='Q38long-'+'abcdefghij'.repeat(25); await p.getByLabel('Password',{exact:true}).fill(long); const v=await p.getByLabel('Password',{exact:true}).inputValue(); await p.getByLabel('Email address',{exact:true}).fill(emailFor('su07',RUNL)); const conf=p.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(long); await p.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click(); await p.waitForTimeout(3000); await shot(p,'login-signup-password-rules-X-007','01-long-paste'); return {len:long.length,kept:v.length,msg:(await text(p,1200)).match(/[^\n]*(characters|too long|at most)[^\n]*/g)}; });
await step('su10',async()=>{ const p=C.page; const w='passwordpassword'; await p.getByLabel('Email address',{exact:true}).fill(emailFor('su10b',RUNL)); await p.getByLabel('Password',{exact:true}).fill(w); const conf=p.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(w); await p.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click(); await p.waitForTimeout(6000); await shot(p,'login-signup-password-rules-X-010','01-common-password'); return (await text(p,1500)).slice(0,900); });
await step('suFail',async()=>{ const p=C.page; await p.goto(BASE,{waitUntil:'networkidle'}); await p.getByText('Sign up as a Coach').click().catch(()=>{}); await p.waitForTimeout(1000); await p.route(/auth\/v1\/signup/,r=>r.abort('failed')); const w=genPw(); await p.getByLabel('Email address',{exact:true}).fill(emailFor('sufail',RUNL)); await p.getByLabel('Password',{exact:true}).fill(w); const conf=p.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(w); await p.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click(); await p.waitForTimeout(17000); await shot(p,'login-signup-password-rules-X-033','01-signup-network-fail'); await p.unrouteAll(); const em=await p.getByLabel('Email address',{exact:true}).inputValue().catch(()=>'?'); return {t:(await text(p,900)),emailKept:em}; });
// SS-09 app opens offline (backend unreachable)
const D=await open();
await step('ss09',async()=>{ const p=D.page; await signIn(p,email,pw); await waitToday(p); await p.route(/supabase\.co/,r=>r.abort('failed')); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(25000); await shot(p,'login-session-stability-X-009','01-open-offline'); const t=await text(p,900); await p.unrouteAll(); return t; });
// SO-06 sign out while offline
await step('so06',async()=>{ const p=D.page; await p.goto(BASE,{waitUntil:'networkidle'}); await waitToday(p); await p.route(/auth\/v1\/logout/,r=>r.abort('failed')); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1000); const so=p.getByRole('button',{name:/^Sign out$/}); if(!(await so.count())) { await p.getByText('Settings and account').first().click(); await p.waitForTimeout(1500); } await p.getByRole('button',{name:/^Sign out$/}).first().click(); await p.waitForTimeout(1500); const cf=p.getByRole('button',{name:/^Sign out$/}); if(await cf.count()) await cf.last().click().catch(()=>{}); await p.waitForTimeout(16000); await shot(p,'login-signout-change-password-X-006','01-signout-offline'); await p.unrouteAll(); const store=await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>/auth-token/.test(k)&&!/code-verifier/.test(k))); return {t:(await text(p,700)),store}; });
// SO-05 sign out of all devices from D; B (fresh sign-in E) cannot renew
const E=await open();
await step('so05',async()=>{ await signIn(E.page,email,pw); await waitToday(E.page); const p=D.page; await signIn(p,email,pw).catch(()=>{}); await waitToday(p); await toSettings(p); await p.getByRole('button',{name:/Sign out of all devices/}).first().click(); await p.waitForTimeout(1200); await shot(p,'login-signout-change-password-X-005','01-confirm-all'); const dlg=await text(p,2500); const cf=p.getByRole('button',{name:/Sign out( of)? (all|everywhere)|^Sign out$/}); await cf.last().click(); await p.waitForTimeout(6000); await shot(p,'login-signout-change-password-X-005','02-after-all');
  const e=E.page; const st=[]; e.on('response',r=>{ if(/grant_type=refresh_token/.test(r.url())) st.push(r.status()); }); await e.evaluate(()=>{ for(let i=0;i<sessionStorage.length;i++){ const k=sessionStorage.key(i); try{ const v=JSON.parse(sessionStorage.getItem(k)); if(v&&v.expires_at){ v.expires_at=Math.floor(Date.now()/1000)+20; sessionStorage.setItem(k,JSON.stringify(v)); } }catch{} } }); for(let i=0;i<20&&!st.length;i++) await e.waitForTimeout(3000); await e.waitForTimeout(4000); await shot(e,'login-signout-change-password-X-005','03-other-device-after'); return {dlg:dlg.match(/Sign out of all devices\?[\s\S]{0,200}/)?.[0],st,eText:(await text(e,500))}; });
for(const x of [A,B,C,D,E]) await x.browser.close();
dump('login',{R,email}); log('cons',JSON.stringify(cons.filter(c=>!/ERR_FAILED|status of 4|status of 5/.test(c.text||''))).slice(0,1500));
