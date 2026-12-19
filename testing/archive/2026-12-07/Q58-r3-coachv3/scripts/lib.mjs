import {createRequire} from 'node:module'; import fs from 'node:fs';
const require=createRequire(import.meta.url); const {chromium}=require('playwright');
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname; export const SHOTS=DIR+'screenshots/';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q58/pw','utf8').trim();
export const emailFor=(role)=>`qa-r3-q58-${role}@example.test`;
export async function launch(){ return chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}); }
export async function newCtx(browser,{size=[390,844],extra={}}={}){ return browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',...extra}); }
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=4000)=>(await page.locator('body').innerText()).slice(0,n);
export const lines=async(page,re,n=9000)=>(await text(page,n)).split('\n').filter(l=>re.test(l));
export const buttons=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,45)));
export const todayIST=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
