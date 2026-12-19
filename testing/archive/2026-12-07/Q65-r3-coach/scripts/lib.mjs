import {createRequire} from 'node:module'; import fs from 'node:fs';
const require=createRequire(import.meta.url); const {chromium}=require('playwright');
export const BASE='https://parent-plus-varcel-edaf0bakl-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname; export const SHOTS=DIR+'screenshots/';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q65/pw','utf8').trim();
export const emailFor=(role)=>`qa-r3-q65-${role}@example.test`;
export const isParent=(role)=>/^parent/.test(role);
export async function launch(){ return chromium.launch({executablePath:'/opt/pw-browsers/chromium',headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}); }
export async function newCtx(browser,{size=[390,844],extra={}}={}){ return browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',permissions:['microphone','clipboard-read','clipboard-write'],...extra}); }
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=4000)=>(await page.locator('body').innerText()).slice(0,n);
export const lines=async(page,re,n=9000)=>(await text(page,n)).split('\n').filter(l=>re.test(l));
export const buttons=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,45)));
export const todayIST=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function waitToday(page){
  for(let i=0;i<4;i++){
    const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);
    if(ok) return;
    const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click();
  }
  throw new Error('workspace did not load');
}
export async function signInPage(page,role,pw=PW){
  await page.goto(BASE+(isParent(role)?'/parent':'/'),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(pw);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(!isParent(role)) await waitToday(page); else await page.getByRole('tab',{name:/Home|Explore/}).first().waitFor({timeout:60000});
}
process.on('uncaughtException',e=>console.error('UNCAUGHT',String(e).slice(0,200))); process.on('unhandledRejection',e=>console.error('UNHANDLED',String(e).slice(0,200)));
export async function shotFull(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p,fullPage:true}); return p.replace(/^.*testing\//,'testing/'); }
export async function openInv(page,name){ { const b=page.getByRole('button',{name:'Back to fees',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} } await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(2500); await page.getByRole('button',{name:'Open invoice for '+name}).click(); await page.waitForTimeout(2500); }
