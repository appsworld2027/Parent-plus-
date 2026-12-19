// Q32 helpers (adapted from Q18-A3/scripts/lib.mjs). No password is stored: sign-up generates one in-process and keeps only the browser session (storage state in the scratchpad, outside the repo).
import { chromium } from '@playwright/test';
import fs from 'node:fs';
export const BASE='https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname;
export const SHOTS=DIR+'screenshots/';
export const RUN=process.env.Q32_RUN||'r1406';
export const STATE=(process.env.Q32_STATE_DIR||'/tmp/claude-0/s/934626150196/scratchpad/q32')+'/state-coach.json';
export const emailFor=(role='coach')=>`qa-q32-${RUN}-${role}@example.test`;
export async function open({size=[390,844], extraArgs=[], fresh=false}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',...extraArgs]});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]}, storageState: !fresh && fs.existsSync(STATE)? STATE: undefined, permissions:['microphone']});
  const page=await ctx.newPage();
  return {browser,ctx,page};
}
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export async function home(page){
  await page.goto(BASE,{waitUntil:'networkidle'});
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  throw new Error('workspace did not load (session expired?)');
}
export function trace(page,ev){ const T=()=>new Date().toISOString().slice(11,23);
 page.on('request',r=>{ if(/rpc\/|functions\/v1|storage\/v1/.test(r.url())&&r.method()!=='OPTIONS') ev.push(T()+' REQ '+r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+(r.postData()||'').slice(0,160)); });
 page.on('requestfinished',async r=>{ if(/rpc\/|functions\/v1|storage\/v1/.test(r.url())&&r.method()!=='OPTIONS'){ const res=await r.response(); ev.push(T()+' DONE '+res?.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+(await res?.text().catch(()=>'')||'').slice(0,200)); }});
 page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(T()+' FAIL '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+r.failure()?.errorText); });
 return T; }
export async function waitIdle(page,max=120000){ const t=Date.now(); while(Date.now()-t<max){ await page.waitForTimeout(500); const tx=await page.locator('body').innerText(); if(!/Saving your recording|Making a draft|Working…/i.test(tx)) return Date.now()-t; } return -1; }
export async function openSpeakFor(page,batch){
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Feedback batch').selectOption({label:batch}); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Speak feedback'}).click(); await page.waitForTimeout(1500);
}
export async function signIn(page,pw){
  await page.goto(BASE,{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(emailFor());
  await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  throw new Error('workspace did not load after retries');
}
