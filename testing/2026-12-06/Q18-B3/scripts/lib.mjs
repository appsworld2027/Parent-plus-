import { chromium } from '@playwright/test';
export const BASE='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const SS='/home/claude/qa-q25/testing/2026-12-06/Q18-B3/screenshots';
export async function open(opts={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:opts.viewport||{width:390,height:844},storageState:opts.state});
  const page=await ctx.newPage();
  const log={console:[],failed:[]};
  page.on('console',m=>{if(m.type()==='error')log.console.push(m.text().slice(0,300))});
  page.on('pageerror',e=>log.console.push('PAGEERROR '+e.message.slice(0,300)));
  page.on('requestfailed',r=>log.failed.push('REQFAILED '+r.url().slice(0,160)+' '+r.failure()?.errorText));
  page.on('response',r=>{if(r.status()>=400)log.failed.push(r.status()+' '+r.request().method()+' '+r.url().slice(0,160))});
  page.__log=log; return {browser,ctx,page,log};
}
export const shot=(page,id,step)=>page.screenshot({path:`${SS}/${id}--${step}.png`,fullPage:true});
export async function texts(page){return (await page.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,3000)}
export const PW=process.env.Q25_PW; if(!PW) throw new Error('set Q25_PW');
export async function signin(page,email,tries=3){
  for(let i=1;i<=tries;i++){ try{ await signin1(page,email); return; }catch(e){ console.log('signin retry',i); if(i===tries) throw e; await page.waitForTimeout(3000);} }
}
async function signin1(page,email){
  await page.goto(BASE); await page.getByLabel('Email address').waitFor(); await page.waitForTimeout(2500); await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password',{exact:true}).fill(PW);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  try{await page.getByText('☰',{exact:true}).first().waitFor({timeout:25000});}catch(e){console.log('SIGNIN-NOT-READY',JSON.stringify(page.__log||''),(await page.locator('body').innerText()).slice(0,500));throw e}
  await page.waitForTimeout(1500);
}
export async function menu(page,row){
  if(!(await page.getByText('☰',{exact:true}).count())){await page.goto(BASE);await page.getByText('☰',{exact:true}).first().waitFor({timeout:25000});}
  await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText(row,{exact:true}).first().click(); await page.waitForTimeout(2500);
}
export async function settle(page,max=25){const t0=Date.now(); for(let i=0;i<max;i++){ if(!/Loading…/.test(await page.locator('body').innerText())) break; await page.waitForTimeout(1000);} return Date.now()-t0;}
