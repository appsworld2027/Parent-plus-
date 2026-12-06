import {browser,page,em,uiSignIn,body,SS,xssState,DIR} from './lib.mjs'; import fs from 'node:fs';
export const ALL=`<script>window.__q45=1</script> <img src=x onerror="window.__q45=2"> Robert'); DROP TABLE students;-- =1+1`;
export async function start(){ const b=await browser(); const p=await page(b); await uiSignIn(p,em('ownerx')); return {b,p}; }
export async function menu(p,t){ await p.getByText('☰').click(); await p.waitForTimeout(1200); await p.getByText(t,{exact:true}).first().click(); await p.waitForTimeout(3000); }
export async function tab(p,t){ await p.getByRole('tab',{name:new RegExp(t)}).click(); await p.waitForTimeout(2500); }
export const shot=(p,n,full=false)=>p.screenshot({path:SS+n+'.png',fullPage:full});
export const out={}; export async function rec(p,id,extra={}){ out[id]={...(await xssState(p)),dialogs:[...p._dialogs],cons:p._cons.slice(-5),fail:p._fail.slice(-5),...extra}; console.log(id,JSON.stringify(out[id])); }
export function dump(name){ const f=DIR+'evidence/'+name+'.json'; fs.writeFileSync(f,JSON.stringify(out,null,1)); }
export const seg=(t,a,b)=>{ const i=t.indexOf(a); return i<0?'':t.slice(i,b?t.indexOf(b,i)+0||undefined:i+800); };
