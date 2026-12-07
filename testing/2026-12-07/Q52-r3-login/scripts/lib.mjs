// Q52 helpers (adapted from Q51). Credentials/state live outside the repo: /tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q52/
import {createRequire} from 'node:module'; import fs from 'node:fs'; import crypto from 'node:crypto';
const {chromium}=createRequire(import.meta.url)('playwright');
export const BASE='https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app';
export const DIR=new URL('..', import.meta.url).pathname; export const SHOTS=DIR+'screenshots/'; export const LOGS=DIR+'logs/';
export const CRED='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q52/';
export const emailFor=(role)=>`qa-r3-q52-${role}@example.test`;
export function acct(){ try{return JSON.parse(fs.readFileSync(CRED+'accounts.json','utf8'));}catch{return {};} }
export function saveAcct(a){ fs.writeFileSync(CRED+'accounts.json',JSON.stringify(a),{mode:0o600}); }
export const newPw=()=>crypto.randomBytes(14).toString('base64').replace(/[+/=]/g,'x')+' aA1!';
export async function open({size=[390,844],state}={}){
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',...(state&&fs.existsSync(state)?{storageState:state}:{})});
  const page=await ctx.newPage(); return {browser,ctx,page};
}
export async function shot(page,id,step){ const p=`${SHOTS}${id}--${step}.png`; await page.screenshot({path:p}); return p.replace(/^.*testing\//,'testing/'); }
export const text=async(page,n=3000)=>(await page.locator('body').innerText()).slice(0,n);
export function log(f,s){ fs.appendFileSync(LOGS+f,s+'\n'); console.log(s.slice(0,400)); }
export async function waitToday(page,t=45000){ await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:t}); }
export async function menu(page,item){ await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(900); await page.getByText(item,{exact:true}).first().click(); await page.waitForTimeout(2500); }
export const btns=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().replace(/\n/g,' ').slice(0,45)));
