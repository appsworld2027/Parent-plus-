// Q38 (lane folder Q18-R2-A) helpers. Passwords are generated in-process and never written or printed.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
export const BASE='https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname;
export const SHOTS=DIR+'screenshots/';
export const REL='testing/2026-12-06/Q18-R2-A/screenshots/';
export const RUN=process.env.RUN||'r2a';
export const STATE='/tmp/claude-0/s/934626150196/scratchpad/q38/state-coach.json';
export const net=[]; export const cons=[];
export const genPw=()=>'Q38!'+crypto.randomBytes(12).toString('base64url')+'x9';
export const emailFor=(role,run=RUN)=>`qa-q38-${run}-${role}@example.test`;
export async function open({state, size=[390,844], extraArgs=[], perms=['microphone'], tz}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',...extraArgs]});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]}, storageState: state && fs.existsSync(state)? state: undefined, permissions:perms, timezoneId:tz});
  if(state && fs.existsSync(state+'.ss')){ const ss=fs.readFileSync(state+'.ss','utf8'); await ctx.addInitScript(ss=>{ if(!sessionStorage.getItem('__q38')){ const o=JSON.parse(ss); for(const k in o) sessionStorage.setItem(k,o[k]); sessionStorage.setItem('__q38','1'); } }, ss); }
  const page=await ctx.newPage();
  page.on('console',m=>{ if(m.type()==='error') cons.push({t:new Date().toISOString(),text:m.text().slice(0,300)}); });
  page.on('pageerror',e=>cons.push({t:new Date().toISOString(),pageerror:String(e).slice(0,300)}));
  page.on('response',r=>{ if(r.status()>=400) net.push({status:r.status(),method:r.request().method(),url:r.url().replace(/\?.*/,'')}); });
  page.on('requestfailed',r=>net.push({failed:r.failure()?.errorText,url:r.url().replace(/\?.*/,'')}));
  return {browser,ctx,page};
}
export async function shot(page,id,step,full=false){ await page.screenshot({path:`${SHOTS}${id}--${step}.png`,fullPage:full}); return `${REL}${id}--${step}.png`; }
export function dump(name,extra={}){ fs.writeFileSync(DIR+`scripts/out/${name}.json`, JSON.stringify({net,cons,...extra},null,1)); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export async function signUp(page,email,pw){
  await page.goto(BASE,{waitUntil:'networkidle'});
  await page.getByText('Sign up as a Coach').click().catch(()=>page.getByRole('button',{name:'Create an account'}).click());
  await page.waitForTimeout(1200);
  await page.getByLabel('Email address',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(pw);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(pw);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.waitForTimeout(6000);
}
export async function signIn(page,email,pw){
  await page.goto(BASE,{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
}
export async function waitToday(page){
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000}).then(()=>true).catch(()=>false);
    if(ok) return true;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  return false;
}
export const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);
// The web app keeps the auth session in sessionStorage (per tab). Save it (tokens only, scratchpad, outside the repo).
export async function saveState(ctx,page,state=STATE){ await ctx.storageState({path:state}); const ss=await page.evaluate(()=>{const o={}; for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i); if(k!=='__q38') o[k]=sessionStorage.getItem(k);} return JSON.stringify(o);}); fs.writeFileSync(state+'.ss',ss); }
