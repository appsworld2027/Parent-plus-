import fs from 'node:fs';
export default async function({L,log,newCtx}){
  const url=fs.readFileSync(L.CR+'pageurl.txt','utf8').trim(); const token=url.split('/c/')[1]; const {browser,page}=await newCtx({size:[390,844]}); page.setDefaultTimeout(30000);
  let hdr=null,bid=null; page.on('request',r=>{ if(/rpc\/get_shared_page_batches/.test(r.url())){ hdr={u:r.url().split('/rest/v1')[0],k:r.headers().apikey}; } }); page.on('response',async r=>{ if(/rpc\/get_shared_page_batches/.test(r.url())){ try{ bid=(await r.json())[0].id; }catch{} } });
  await page.goto(url,{waitUntil:'domcontentloaded'}); await page.getByRole('button',{name:'Ask for a trial in q59 Trials Batch',exact:true}).click(); await page.getByLabel('Child age',{exact:true}).waitFor();
  const fill=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
  for(const [tag,age,child,parent] of [['age1','1','q59 Age','Meera'],['age18','18','q59 Age','Meera'],['blank child','6','','Meera'],['age ab','ab','q59 Age','Meera']]){ await fill('Child first name',child); await fill('Child age',age); await fill('Your first name',parent); await fill('Your phone number','9000059199'); await page.getByRole('button',{name:'Send request',exact:true}).click(); await page.waitForTimeout(1200); log(tag+': '+JSON.stringify((await page.locator('[role=alert]').allInnerTexts()).map(a=>a.slice(0,80)))); if(tag==='age1') await L.shot(page,'trial-requests-CP4.2-N','01-age-1-refused'); }
  // offline send
  await fill('Child first name','q59 Offline Visitor'); await fill('Child age','6'); await page.route('**/rest/v1/rpc/submit_visitor_request_v2*',r=>r.abort('failed')); await page.getByRole('button',{name:'Send request',exact:true}).click(); await page.waitForTimeout(2500); log('offline visitor send: '+JSON.stringify((await page.locator('[role=alert]').allInnerTexts()).map(a=>a.slice(0,90)))+' child kept='+await page.getByLabel('Child first name',{exact:true}).inputValue()); await L.shot(page,'coach-plus-trial-waitlist-X-017','01-visitor-offline'); await page.unroute('**/rest/v1/rpc/submit_visitor_request_v2*');
  // burst of 100
  if(!hdr||!bid){ log('no hdr/bid'); await browser.close(); return; }
  const res={}; const call=async(i)=>{ const r=await fetch(hdr.u+'/rest/v1/rpc/submit_visitor_request_v2',{method:'POST',headers:{apikey:hdr.k,authorization:'Bearer '+hdr.k,'content-type':'application/json'},body:JSON.stringify({p_token:token,batch_in:bid,kind_in:'trial',child_in:'q59 Burst '+i,age_in:6,parent_in:'Meera',phone_in:'90000593'+String(i).padStart(2,'0'),note_in:''})}); const t=await r.text(); const k=r.status+' '+t.slice(0,40); res[k]=(res[k]||0)+1; };
  const t0=Date.now(); await Promise.all(Array.from({length:100},(_,i)=>call(i))); log('burst 100 anon submits in '+(Date.now()-t0)+' ms: '+JSON.stringify(res));
  await browser.close();
}
