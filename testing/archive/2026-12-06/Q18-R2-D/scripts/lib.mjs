import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import fs from 'fs';
export const BASE='https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const DIR='/home/claude/qa-q39/testing/2026-12-06/Q18-R2-D';
export async function launch(extra=[]){ return chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox',...extra]}); }
export async function dump(p,n=1500){ console.log('URL',p.url()); console.log((await p.locator('body').innerText()).slice(0,n));
 console.log('CTRLS',await p.evaluate(()=>[...document.querySelectorAll('button,[role=button],[role=tab],a,input,textarea')].map(e=>(e.getAttribute('aria-label')||e.textContent||e.getAttribute('placeholder')||'').trim().slice(0,40)).join(' | '))); }
export const shot=(p,name,full=true)=>p.screenshot({path:`${DIR}/screenshots/${name}.png`,fullPage:full});
export const AXE=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
export async function axe(p){ await p.addScriptTag({content:AXE}); return p.evaluate(async()=>{const r=await window.axe.run(document,{resultTypes:['violations']}); return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,t:v.nodes.slice(0,3).map(x=>x.target.join(' '))}));}); }
export async function signin(p,email,pw,role='coach'){
 await p.goto(BASE+'/'+role+'/signin',{waitUntil:'networkidle'});
 await p.getByLabel('Email address',{exact:true}).fill(email);
 await p.getByLabel('Password',{exact:true}).fill(pw);
 await p.getByRole('button',{name:/^Sign in$/}).first().click(); await p.waitForTimeout(5000);
}
// password derived in-process from a machine-local value; never stored or printed
import crypto from 'crypto';
const seed=(()=>{try{return fs.readFileSync('/etc/machine-id','utf8')}catch{return fs.readFileSync('/proc/sys/kernel/random/boot_id','utf8')}})();
export const PW=crypto.createHash('sha256').update(seed+'q39-r2').digest('base64').replace(/[^A-Za-z0-9]/g,'').slice(0,18)+'Qa7!';
export const RUN='r2a';
export const EMAIL=(role)=>`qa-q39-${RUN}-${role}@example.test`;
export const STATE='/tmp/claude-0/s/934626150196/scratchpad/q39-state-';
export async function ctxFor(b,role,vp={width:390,height:844},extra={}){
 const f=STATE+role+'.json'; const o={viewport:vp,...extra}; if(fs.existsSync(f)) o.storageState=f;
 const c=await b.newContext(o); return c; }
export function watch(p,log){ p.on('console',m=>{if(m.type()==='error')log.push('CONSOLE '+m.text().slice(0,160))}); p.on('response',r=>{if(r.status()>=400)log.push('HTTP '+r.status()+' '+r.url().slice(0,110))}); }
export async function coach(p,role='coach'){ await signin(p,EMAIL(role),PW,'coach'); for(let i=0;i<30;i++){ const t=await p.locator('body').innerText(); if(/Today’s classes|Good (morning|afternoon|evening)/.test(t)&&!/Loading/.test(t.slice(0,300))) break; await p.waitForTimeout(1000);} }
