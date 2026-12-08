import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); export const {chromium}=require('playwright');
import fs from 'node:fs';
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname; export const SHOTS=DIR+'screenshots/';
export const CR='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q60/';
export const shared=()=>JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/shared2.json','utf8'));
export async function open({size=[390,844],state}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',...(state?{storageState:state}:{})});
  const page=await ctx.newPage(); return {browser,ctx,page};
}
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export async function waitToday(page){ for(let i=0;i<4;i++){ const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false); if(ok) return; const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click(); } throw new Error('workspace did not load'); }
export async function signInPw(page,email,pw,role='coach'){
  await page.goto(BASE+(role==='coach'?'/':'/parent'),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(email); await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(role==='coach') await waitToday(page); else await page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000});
}
export async function menu(page,item){ await page.getByRole('button',{name:/^Menu/}).first().click().catch(async()=>{ await page.getByText('☰',{exact:true}).first().click(); }); await page.waitForTimeout(800); await page.getByText(item,{exact:true}).first().click(); await page.waitForTimeout(2000); }
