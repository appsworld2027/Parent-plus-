import { createRequire } from 'node:module'; import fs from 'node:fs';
const require=createRequire(import.meta.url); export const { chromium }=require('playwright');
export const BASE='https://parent-plus-varcel-9wmeoqmrs-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname;
export const CRED=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/shared.json','utf8'));
export const STATE='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q64/coach-state.json';
export async function newCtx(browser,state){ return browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN',...(state?{storageState:state}:{})}); }
export const launch=()=>chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
export const shot=async(page,id,step)=>{const p=`${DIR}screenshots/${id}--${step}.png`; await page.screenshot({path:p}); return p;};
export const text=async(page,n=4000)=>(await page.locator('body').innerText()).slice(0,n);
export async function signInCoach(page){
  await page.goto(BASE+'/',{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(CRED.coach.email);
  await page.getByLabel('Password',{exact:true}).fill(CRED.coach.password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByRole('button',{name:/^Menu/}).first().waitFor({timeout:60000}); await page.waitForTimeout(4000);
}
export async function menu(page,item){ await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText(item,{exact:true}).first().click(); await page.waitForTimeout(3000); }
