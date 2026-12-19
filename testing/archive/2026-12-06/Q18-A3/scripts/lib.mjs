import { chromium } from '@playwright/test';
import fs from 'node:fs';
export const BASE='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname;
export const SHOTS=DIR+'screenshots/';
export const RUN='r1206';
export const net=[]; export const cons=[];
export async function open({state, size=[390,844], extraArgs=[], perms=['microphone']}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',...extraArgs]});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]}, storageState: state && fs.existsSync(state)? state: undefined, permissions:perms});
  const page=await ctx.newPage();
  page.on('console',m=>{ if(m.type()==='error') cons.push({t:Date.now(),text:m.text().slice(0,300)}); });
  page.on('pageerror',e=>cons.push({t:Date.now(),pageerror:String(e).slice(0,300)}));
  page.on('response',r=>{ if(r.status()>=400) net.push({status:r.status(),method:r.request().method(),url:r.url().replace(/\?.*/,'')}); });
  page.on('requestfailed',r=>net.push({failed:r.failure()?.errorText,url:r.url().replace(/\?.*/,'')}));
  return {browser,ctx,page};
}
export async function shot(page,id,step){ await page.screenshot({path:`${SHOTS}${id}--${step}.png`,fullPage:false}); return `testing/2026-12-06/Q18-A3/screenshots/${id}--${step}.png`; }
export function dump(name){ fs.writeFileSync(DIR+`diag-${name}.json`, JSON.stringify({net,cons},null,1)); }
export const PW=process.env.Q27_PW; // fictional account password from env only (rotated 6 Dec after an early commit held the old one)
export const emailFor=(role)=>`qa-q27-${RUN}-${role}@example.test`;
export async function signIn(page, role='coach'){
  await page.goto(BASE+(role==='parent'?'/parent':''),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(emailFor(role));
  await page.getByLabel('Password',{exact:true}).fill(PW);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:role==='parent'?'Parent Home':'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  throw new Error('workspace did not load after retries');
}
export const text=async(page,n=2000)=>(await page.locator('body').innerText()).slice(0,n);
