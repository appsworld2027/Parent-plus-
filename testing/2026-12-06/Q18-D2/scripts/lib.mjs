import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
export const BASE='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const DIR='/home/claude/qa-q29/testing/2026-12-06/Q18-D2';
export async function launch(){ return chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); }
export async function dump(p,n=1500){ console.log('URL',p.url()); console.log((await p.locator('body').innerText()).slice(0,n));
 console.log('CTRLS',await p.evaluate(()=>[...document.querySelectorAll('button,[role=button],[role=tab],a,input,textarea')].map(e=>(e.getAttribute('aria-label')||e.textContent||e.getAttribute('placeholder')||'').trim().slice(0,40)).join(' | '))); }
export const shot=(p,name,full=true)=>p.screenshot({path:`${DIR}/screenshots/${name}.png`,fullPage:full});
