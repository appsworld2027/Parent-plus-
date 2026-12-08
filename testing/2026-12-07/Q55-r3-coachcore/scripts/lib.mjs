// Q55 helpers (adapted from Q51/Q50). Pinned target for the whole round.
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); export const { chromium }=require('playwright');
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname; export const SHOTS=DIR+'screenshots/';
export const emailFor=(role='coach')=>`qa-r3-q55-${role}@example.test`;
export async function open({size=[390,844], browser}={}){
  browser=browser||await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN'});
  const page=await ctx.newPage(); return {browser,ctx,page};
}
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export async function waitToday(page){
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return; const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  } throw new Error('workspace did not load');
}
export async function signIn(page,pw,role='coach'){
  const parent=role.startsWith('parent');
  await page.goto(BASE+(parent?'/parent':'/'),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(emailFor(role));
  await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(!parent) await waitToday(page); else await page.getByRole('tab',{name:/Parent Explore|Home/}).first().waitFor({timeout:60000});
}
export const todayIST=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
export const btns=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().slice(0,50)));
export async function goTab(page,name){ await page.getByRole('tab',{name,exact:true}).click(); await page.waitForTimeout(1500); }
