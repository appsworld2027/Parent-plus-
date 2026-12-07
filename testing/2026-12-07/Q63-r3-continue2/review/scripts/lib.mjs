import { createRequire } from 'node:module';
const require=createRequire('/home/user/Parent-plus-/package.json');
export const { chromium } = require('playwright');
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const SH=new URL('../screenshots/',import.meta.url).pathname;
export const LOG=new URL('../logs/',import.meta.url).pathname;
import fs from 'node:fs';
export const log=(f,s)=>{ console.log(s); fs.appendFileSync(LOG+f,s+'\n'); };
export async function launch(){ return chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}); }
export async function newPage(b,size=[390,844]){ const ctx=await b.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN'}); return {ctx,page:await ctx.newPage()}; }
export const text=async(p,n=30000)=>(await p.locator('body').innerText()).slice(0,n);
export const lines=async(p,re,n=30000)=>(await text(p,n)).split('\n').filter(l=>re.test(l));
export async function shot(p,id,step){ await p.screenshot({path:`${SH}${id}--${step}.png`}); }
export async function waitToday(page){ for(let i=0;i<4;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false)) return; const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click(); } throw new Error('no workspace'); }
export async function signIn(page,email,pw){ await page.goto(BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill(email); await page.getByLabel('Password',{exact:true}).fill(pw); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await waitToday(page); }
export async function sched(page){ const dm=page.getByRole('button',{name:'Dismiss',exact:true}); if(await dm.count()) await dm.first().click({timeout:2000}).catch(()=>{}); await page.getByRole('tab',{name:'Schedule',exact:true}).click({force:true}); await page.waitForTimeout(1500); const bk=page.getByRole('button',{name:'Back to classes'}); if(await bk.count()) await bk.click(); await page.waitForTimeout(500); const lv=page.getByRole('button',{name:'Leave this form'}); if(await lv.count()){ await lv.click(); await page.waitForTimeout(800); await page.getByRole('tab',{name:'Schedule',exact:true}).click({force:true}).catch(()=>{}); await page.waitForTimeout(1200);} }
export async function jump(page,iso){ await sched(page); if(!(await page.getByLabel('Class date (YYYY-MM-DD)').count())){ await page.getByRole('button',{name:'Jump to a date'}).click(); await page.waitForTimeout(600);} await page.getByLabel('Class date (YYYY-MM-DD)').fill(iso); await page.getByRole('button',{name:'Show date'}).click(); await page.waitForTimeout(2500); }
export async function openBatch(page,name){ await page.unroute('**/rest/v1/**').catch(()=>{}); await sched(page); await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500); const bk=page.getByRole('button',{name:'Back to students'}); if(await bk.count()) await bk.click().catch(()=>{}); const bb=page.getByRole('button',{name:'Batches',exact:true}); if(await bb.count()) await bb.click(); await page.waitForTimeout(800); const b2=page.getByRole('button',{name:'Back to batches'}); if(await b2.count()){ await b2.click(); await page.waitForTimeout(800);} await page.getByRole('button',{name:'Open batch '+name,exact:true}).click(); await page.waitForTimeout(2500); }
export async function scrollTo(page,txt){ await page.getByText(txt,{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await page.waitForTimeout(300); }
