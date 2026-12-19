import {chromium} from '/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q60-review/node_modules/playwright/index.mjs';
import fs from 'node:fs';
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const SH='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q60-review/testing/2026-12-07/Q60-r3-coachpage/review/screenshots/';
export const cred=()=>JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q60-review/coach.json','utf8'));
export async function open(size=[390,844]){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const c=await b.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN'});const p=await c.newPage();p.setDefaultTimeout(30000);return {b,c,p};}
export const shot=(p,id,step)=>p.screenshot({path:`${SH}${id}--${step}.png`});
export const txt=async(p,n=2500)=>(await p.locator('body').innerText()).slice(0,n);
export async function signin(p){const {em,pw}=cred();await p.goto(BASE+'/',{waitUntil:'networkidle'});await p.getByLabel('Email address',{exact:true}).fill(em);await p.getByLabel('Password',{exact:true}).fill(pw);await p.getByRole('button',{name:'Sign in',exact:true}).click();}
export async function menu(p,item){await p.getByRole('button',{name:/^Menu/}).first().click();await p.waitForTimeout(800);await p.getByText(item,{exact:true}).first().click();await p.waitForTimeout(2000);}
