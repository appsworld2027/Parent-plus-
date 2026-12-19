import { chromium } from '@playwright/test';
import { randomBytes } from 'node:crypto';
export const BASE='https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const SS='/home/claude/qa-q37/testing/2026-12-06/Q18-R2-B3/screenshots';
export const STATE='/tmp/claude-0/s/934626150196/scratchpad/state'; // session tokens only, outside the repo; no passwords stored
export const newPassword=()=> 'Qa!'+randomBytes(12).toString('base64url')+'9z';
export async function open(opts={}){
  const args=['--no-sandbox',...(opts.args||[])];
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args});
  const ctx=await browser.newContext({viewport:opts.viewport||{width:390,height:844},storageState:opts.state,permissions:opts.permissions,timezoneId:opts.tz});
  const page=await ctx.newPage();
  const log={console:[],failed:[]};
  page.on('console',m=>{if(m.type()==='error')log.console.push(m.text().slice(0,300))});
  page.on('pageerror',e=>log.console.push('PAGEERROR '+e.message.slice(0,300)));
  page.on('requestfailed',r=>log.failed.push('REQFAILED '+r.url().slice(0,160)+' '+r.failure()?.errorText));
  page.on('response',r=>{if(r.status()>=400)log.failed.push(r.status()+' '+r.request().method()+' '+r.url().slice(0,160))});
  page.__log=log; return {browser,ctx,page,log};
}
export const shot=(page,id,step)=>page.screenshot({path:`${SS}/${id}--${step}.png`,fullPage:true});
export async function texts(page,n=3000){return (await page.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,n)}
export async function signup(page,email,pw,role='Coach'){
  await page.goto(BASE); await page.getByText('Sign up as a '+role).click(); await page.waitForTimeout(1500);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByLabel('Confirm password').fill(pw);
  await page.getByRole('button',{name:'Create account'}).click();
  await page.waitForTimeout(8000);
}
export async function signin(page,email,pw){
  await page.goto(BASE); await page.getByLabel('Email address').waitFor(); await page.waitForTimeout(2500);
  await page.getByLabel('Email address').fill(email); await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.waitForTimeout(8000);
}
export async function menu(page,row){
  await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1200);
  await page.getByText(row,{exact:true}).first().click(); await page.waitForTimeout(2500);
}
export async function settle(page,max=25){const t0=Date.now(); for(let i=0;i<max;i++){ if(!/Loading…/.test(await page.locator('body').innerText())) break; await page.waitForTimeout(1000);} return Date.now()-t0;}
export async function home(page){ await page.goto(BASE); await page.getByText('☰',{exact:true}).first().waitFor({timeout:30000}); await page.waitForTimeout(2500); }
