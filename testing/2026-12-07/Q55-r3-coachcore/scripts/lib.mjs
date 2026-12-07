import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright');
// Q51 helpers (adapted from Q50). Target: MM/development preview alias (verified to serve 79a8da5d, dpl_C828PjRvEvwbgHXYoP3f9m1NAV1N).
// Q51 helpers (adapted from Q50). BASE is pinned per run (see RUN_LOG.md); final run: f8b220b1, dpl_CTMHguSdGWPiNkPaN8HgRhSsz1eq.
export const BASE=process.env.Q55_BASE||'https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app'; // pinned per run, see RUN_LOG.md
export const DIR=new URL('..', import.meta.url).pathname;
export const SHOTS=DIR+'screenshots/';
export const RUN=process.env.Q55_RUN||'r0701';
export const emailFor=(role='coach')=>`qa-r3-q55-${role}@example.test`;
export async function open({size=[390,844], extraArgs=[], state}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox',...extraArgs]});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',storageState:state,permissions:['microphone']});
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
