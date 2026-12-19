// Q53 R3 helpers. Target pinned: Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f).
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
export const { chromium } = require('playwright');
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname;
export const SHOTS=DIR+'screenshots/';
export const emailFor=(role='coach')=>`qa-r3-q53-review-${role}@example.test`;
export const CRED='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q53-review/';
export async function launch(){ return chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}); }
export async function newCtx(browser,{size=[390,844],extra={}}={}){
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',...extra});
  const page=await ctx.newPage(); return {ctx,page};
}
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export const lines=async(page,re,n=8000)=>(await text(page,n)).split('\n').filter(l=>re.test(l));
export async function waitToday(page){
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  throw new Error('workspace did not load');
}
export async function signIn(page,email,pw,role='coach'){
  await page.goto(BASE+(role==='parent'?'/parent':'/'),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(role==='parent') await page.getByRole('tab',{name:/Parent (Explore|Home)/}).first().waitFor({timeout:60000}); else await waitToday(page);
}
export const buttons=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().slice(0,50)));
export function trace(page,ev,re=/rpc\/|rest\/v1\//){ const T=()=>new Date().toISOString().slice(11,23);
 page.on('request',r=>{ if(re.test(r.url())&&r.method()!=='OPTIONS') ev.push(T()+' REQ '+r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'').slice(0,100)+' '+(r.postData()||'').slice(0,200)); });
 page.on('requestfinished',async r=>{ if(re.test(r.url())&&r.method()!=='OPTIONS'){ const res=await r.response(); ev.push(T()+' DONE '+res?.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+((await res?.text().catch(()=>''))||'').slice(0,200)); }});
 page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(T()+' FAIL '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+r.failure()?.errorText); });
 return T; }
export const todayIST=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
import fs from 'node:fs';
// save one screenshot under several test ids
export async function shots(page,ids,step,opts={}){ const out=[]; const first=`${SHOTS}${ids[0]}--${step}.png`; await page.screenshot({path:first,...opts}); out.push(first); for(const id of ids.slice(1)){ const p=`${SHOTS}${id}--${step}.png`; fs.copyFileSync(first,p); out.push(p);} return out.map(p=>p.replace(/^.*testing\//,'testing/')); }
