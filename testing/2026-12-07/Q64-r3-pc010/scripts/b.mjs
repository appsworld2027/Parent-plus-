import fs from 'node:fs'; import * as L from './lib.mjs';
const log=(...a)=>console.log(...a);
const sh=L.shared(); const url=fs.readFileSync(L.CR+'pageurl.txt','utf8').trim().replace(/^https:\/\/[^/]+/,L.BASE); const token=url.split('/c/')[1];
const ID='trial-requests-X-001';
// --- visitor
const v=await L.open(); const vp=v.page; vp.setDefaultTimeout(30000);
let hdr=null; vp.on('request',r=>{ if(/rpc\/get_shared_page_batches/.test(r.url())) hdr={u:r.url().split('/rest/v1')[0],k:r.headers().apikey}; });
await vp.goto(url,{waitUntil:'domcontentloaded'}); await vp.getByRole('button',{name:/^Ask for a trial in /}).first().click(); await vp.getByLabel('Child age',{exact:true}).waitFor();
const fill=async(l,x)=>vp.getByLabel(l,{exact:true}).fill(x);
const send=async(child,phone)=>{ await fill('Child first name',child); await fill('Child age','6'); await fill('Your first name','Meera Test'); await fill('Your phone number',phone); await vp.getByRole('button',{name:'Send request',exact:true}).click(); await vp.waitForTimeout(2500); };
await send('q64 Visitor Ria Test','9000064001'); log('visitor ui:',(await L.text(vp,400)).replace(/\n+/g,' | ')); await L.shot(vp,ID,'01-visitor-sent');
// second UI request (for regression)
await vp.goto(url,{waitUntil:'domcontentloaded'}); await vp.getByRole('button',{name:/^Ask for a trial in /}).first().click(); await vp.getByLabel('Child age',{exact:true}).waitFor();
await send('q64 Seen Kiara Test','9000064002'); log('visitor ui 2:',(await L.text(vp,300)).replace(/\n+/g,' | '));
// legacy no-batch page request via the page's own RPC
const rr=await fetch(hdr.u+'/rest/v1/rpc/submit_visitor_request',{method:'POST',headers:{apikey:hdr.k,authorization:'Bearer '+hdr.k,'content-type':'application/json'},body:JSON.stringify({p_token:token,child_in:'q64 Legacy Aarav Test',phone_in:'9000064003',note_in:'q64 page request without a batch'})}); log('legacy rpc',rr.status,(await rr.text()).slice(0,60));
await v.browser.close();
fs.writeFileSync('../logs/b.done','ok');
