import { createClient } from '/home/user/Parent-plus-/node_modules/@supabase/supabase-js/dist/index.mjs';
import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import crypto from 'node:crypto';
const ROOT='/home/claude/qa-q40/';
const cfg = JSON.parse(fs.readFileSync(ROOT+'config/public-client.json','utf8'));
export const URL_ = cfg.supabaseUrl, KEY = cfg.supabasePublishableKey;
export const B='https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const DIR=ROOT+'testing/2026-12-06/Q18-R2-S/'; export const SS=DIR+'screenshots/';
export const RUN=process.env.Q45_RUN||'1745'; export const em=r=>`qa-q40-${RUN}-${r}@example.test`;
// Password derived in-process from the machine boot id; never written to any file or printed.
export const PW = crypto.createHash('sha256').update(fs.readFileSync('/proc/sys/kernel/random/boot_id','utf8')+RUN).digest('base64url').slice(0,22)+'-Qx9';
const tfetch=(u,o={})=>fetch(u,{...o,signal:AbortSignal.timeout(20000)});
export const client = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: tfetch } });
export const STATE = '/tmp/claude-0/s/934626150196/scratchpad/q45-state.json'; // ids only
export const load = () => fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE,'utf8')) : {};
export const save = s => fs.writeFileSync(STATE, JSON.stringify(s, null, 1));
export async function signIn(email) { const c = client(); const r = await c.auth.signInWithPassword({ email, password: PW }); if (r.error) throw new Error(email+': '+r.error.message); return c; }
export async function signup(email){ const c=client(); const r=await c.auth.signUp({email,password:PW}); if(r.error && !/already/i.test(r.error.message)) throw r.error; return signIn(email); }
export const PROBES=['<script>window.__q45=1</script>',"Robert'); DROP TABLE students;--",'<img src=x onerror="window.__q45=2">','=1+1'];
export async function browser(){ return chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); }
export async function page(b,{w=390,h=844,state}={}){ const ctx=await b.newContext({viewport:{width:w,height:h},...(state&&fs.existsSync(state)?{storageState:state}:{})}); const p=await ctx.newPage();
  p._dialogs=[]; p._cons=[]; p._fail=[];
  p.on('dialog',d=>{p._dialogs.push(d.message()); d.dismiss().catch(()=>{});}); p.on('console',m=>{ if(m.type()==='error') p._cons.push(m.text().slice(0,160)); });
  p.on('response',r=>{ if(r.status()>=400) p._fail.push(r.status()+' '+r.url().replace(/\?.*/,'').slice(0,120)); });
  return p; }
export async function uiSignIn(p,email){ await p.goto(B,{waitUntil:'networkidle'}); await p.locator('input').first().fill(email); await p.locator('input[type=password]').first().fill(PW);
  await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(6000); }
export async function xssState(p){ return p.evaluate(()=>({flag:window.__q45??null, injectedImg:document.querySelectorAll('img[src="x"]').length, injectedScript:[...document.querySelectorAll('script')].filter(s=>s.textContent.includes('__q45')).length})); }
export const body=p=>p.locator('body').innerText();
