import {createRequire} from 'node:module'; const chromium=createRequire(import.meta.url)('playwright').chromium;
// Q51 helpers (adapted from Q50). Target: MM/development preview alias (verified to serve 79a8da5d, dpl_C828PjRvEvwbgHXYoP3f9m1NAV1N).
// Q51 helpers (adapted from Q50). BASE is pinned per run (see RUN_LOG.md); final run: f8b220b1, dpl_CTMHguSdGWPiNkPaN8HgRhSsz1eq.
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app'; // pinned per run, see RUN_LOG.md
export const DIR='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q57-review/testing/2026-12-07/Q57-r3-fees/review/';
export const SHOTS=DIR+'screenshots/';
export const RUN=process.env.Q57_RUN||'a';
export const emailFor=(role='coach')=>`qa-r3-q57-review-${role}@example.test`;
export async function open({size=[390,844], extraArgs=[], ctxOpts={}}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox',...extraArgs]});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',...ctxOpts});
  const page=await ctx.newPage();
  return {browser,ctx,page};
}
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export const lines=async(page,re,n=6000)=>(await text(page,n)).split('\n').filter(l=>re.test(l));
export async function waitToday(page){
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  throw new Error('workspace did not load');
}
export async function signIn(page,pw,role='coach'){
  await page.goto(BASE+(role==='coach'?'/':'/parent'),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(emailFor(role));
  await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(role==='coach') await waitToday(page); else await page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000});
}
export function trace(page,ev,re=/rpc\/|rest\/v1\//){ const T=()=>new Date().toISOString().slice(11,23);
 page.on('request',r=>{ if(re.test(r.url())&&r.method()!=='OPTIONS') ev.push(T()+' REQ '+r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,140)+' '+(r.postData()||'').slice(0,160)); });
 page.on('requestfinished',async r=>{ if(re.test(r.url())&&r.method()!=='OPTIONS'){ const res=await r.response(); ev.push(T()+' DONE '+res?.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+((await res?.text().catch(()=>''))||'').slice(0,200)); }});
 page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(T()+' FAIL '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+r.failure()?.errorText); });
 return T; }
export const buttons=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().slice(0,50)));
export async function menu(page,item){ await page.getByRole('button',{name:/^Menu/}).first().click().catch(async()=>{ await page.getByText('☰',{exact:true}).first().click(); }); await page.waitForTimeout(1000); await page.getByText(item,{exact:true}).first().click(); await page.waitForTimeout(2500); }
export const todayIST=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
import fs from 'node:fs';
export function rec(id,status,reason,actual,evidence=[],issue=''){ fs.appendFileSync(DIR+'logs/results.jsonl',JSON.stringify({id,status,reason,actual,evidence,issue,t:new Date().toISOString()})+'\n'); }
export const E=(id,...steps)=>steps.map(s=>`testing/2026-12-07/Q57-r3-fees/screenshots/${id}--${s}.png`);
export async function ctxFrom(browser,ctx,{size=[390,844],tz='Asia/Kolkata',time=null}={}){
  const st=await ctx.storageState({indexedDB:true}); const c=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:tz,locale:'en-IN',storageState:st});
  const p=await c.newPage(); if(time) await p.clock.setFixedTime(new Date(time)); return {ctx:c,page:p}; }
export const openFees=async(page)=>{ const b=page.getByRole('button',{name:'Back to fees',exact:true}); if(await b.count()) await b.first().click().catch(()=>{}); await page.getByRole('tab',{name:'Fees',exact:true}).click({force:true,timeout:8000}).catch(()=>{}); await page.waitForTimeout(3000); };
export const openInv=async(page,n)=>{ await openFees(page); await page.getByRole('button',{name:new RegExp('Open invoice for '+n)}).first().click(); await page.waitForTimeout(2500); };
// Fake "today" in the page only: Date is fixed; auth token responses get a far-future expiry so the client keeps the session (server still validates the real JWT).
export async function shiftClock(page,iso){
  await page.route('**/auth/v1/token*',async r=>{ const res=await r.fetch(); let j; try{ j=await res.json(); }catch{ return r.fulfill({response:res}); }
    if(j&&j.access_token){ j.expires_in=86400*400; j.expires_at=Math.floor(new Date(iso).getTime()/1000)+86400*400; }
    r.fulfill({response:res,body:JSON.stringify(j),headers:{...res.headers(),'content-length':undefined}}); });
  await page.clock.setFixedTime(new Date(iso)); }
export async function axeRun(page){ await page.addScriptTag({path:'/home/user/Parent-plus-/node_modules/axe-core/axe.min.js'}); return page.evaluate(async()=>{ const r=await axe.run(document,{resultTypes:['violations']}); return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help.slice(0,70)})); }); }
export async function tabs(page,n=14){ const out=[]; for(let i=0;i<n;i++){ await page.keyboard.press('Tab'); await page.waitForTimeout(150); out.push(await page.evaluate(()=>{ const a=document.activeElement; if(!a||a===document.body) return 'body'; const cs=getComputedStyle(a); return (a.getAttribute('aria-label')||a.innerText||a.tagName).trim().slice(0,32)+' ['+a.getAttribute('role')+'] outline='+cs.outlineStyle+'/'+cs.outlineWidth+' shadow='+(cs.boxShadow!=='none'); })); } return out; }
export const hscroll=(page)=>page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:window.innerWidth}));
export const CRED='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q57-review/';
export async function openCoach(opts={}){ const o=await open({ctxOpts:{storageState:CRED+'coach.json',...(opts.ctxOpts||{})},size:opts.size}); await o.page.goto(BASE,{waitUntil:'networkidle'}); await waitToday(o.page); return o; }
