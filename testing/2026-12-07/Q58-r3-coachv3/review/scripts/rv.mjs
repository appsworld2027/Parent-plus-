import {createRequire} from 'node:module'; import fs from 'node:fs';
const require=createRequire('/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58-review/node_modules/'); 
export const {chromium}=require('playwright');
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
const CD='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q58-review/';
export const PW=fs.readFileSync(CD+'pw','utf8').trim();
export const SH='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58-review/testing/2026-12-07/Q58-r3-coachv3/review/screenshots/';
export const em=(r)=>`qa-r3-q58-review-${r}@example.test`;
export const launch=()=>chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
export const ctx=(b,extra={})=>b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN',...extra});
export const shot=(p,id,step)=>p.screenshot({path:`${SH}${id}--${step}.png`});
export const text=async(p,n=4000)=>(await p.locator('body').innerText()).slice(0,n);
export const state=CD+'coach-state.json';
export async function signin(b,role='coach',extra={}){const c=await ctx(b,extra);const p=await c.newPage();await p.goto(BASE+(role==='parent'?'/parent':''),{waitUntil:'networkidle'});
 await p.getByLabel('Email address',{exact:true}).fill(em(role));await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
 await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000});return [c,p];}
