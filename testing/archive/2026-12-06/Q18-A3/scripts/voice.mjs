// helpers for voice flows, imported via dynamic import in x.mjs bodies
export function netlog(page){ const log=[]; page.on('response',async r=>{ const u=r.url(); if(/functions\/v1|rpc\/|storage\/v1/.test(u)){ let b=''; try{b=(await r.text()).slice(0,400)}catch{}; log.push({t:new Date().toISOString(),s:r.status(),m:r.request().method(),u:u.replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,''),b}); }}); return log; }
export async function openSpeak(page){
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Feedback batch').selectOption({label:'Clay Juniors'}); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Speak feedback'}).click(); await page.waitForTimeout(1500);
}
import fs from 'node:fs';
export const Q='/tmp/claude-0/s/934626150196/scratchpad/q27/';
export async function waitGo(name,ms=600000){ const f=Q+'go-'+name; const t=Date.now(); while(!fs.existsSync(f)){ if(Date.now()-t>ms) throw new Error('no go '+name); await new Promise(r=>setTimeout(r,1000)); } fs.unlinkSync(f); }
export function trace(page,ev){ const T=()=>new Date().toISOString().slice(11,23);
 page.on('request',r=>{ if(/supabase\.co/.test(r.url())&&!/auth\/v1/.test(r.url())&&r.method()!=='OPTIONS'&&!/rest\/v1\/(students|enrolments|class_sessions|observations|batches)$/.test(r.url().replace(/\?.*/,''))) ev.push(T()+' REQ '+r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+(r.postData()||'').slice(0,250)); });
 page.on('requestfinished',async r=>{ if(/rpc|functions|storage|voice/.test(r.url())&&r.method()!=='OPTIONS'){ const res=await r.response(); ev.push(T()+' DONE '+res?.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+(await res?.text().catch(()=>'')).slice(0,250)); }});
 page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(T()+' FAIL '+r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+r.failure()?.errorText); });
 return T; }
export async function openSpeakFor(page,batch){
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Feedback batch').selectOption({label:batch}); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Speak feedback'}).click(); await page.waitForTimeout(1500);
}
export async function waitIdle(page){ for(let i=0;i<120;i++){ await page.waitForTimeout(500); const tx=(await page.locator('body').innerText()); if(!/Saving your recording|Making a draft|Working…/i.test(tx)) return; } }
