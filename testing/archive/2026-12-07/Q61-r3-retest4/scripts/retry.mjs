export default async function({page,L,log,q}){
  const ev=[]; const T=()=>new Date().toISOString().slice(11,23); const t0=Date.now();
  page.on('response',async r=>{ if(/functions\/v1\/voice-draft/.test(r.url())) ev.push(T()+' RESP voice-draft '+r.status()+' '+((await r.text().catch(()=>''))||'').slice(0,200)); });
  page.on('requestfailed',r=>{ if(/voice-draft/.test(r.url())) ev.push(T()+' FAIL voice-draft '+r.failure()?.errorText); });
  page.on('request',r=>{ if(/voice-draft|create_voice_note/.test(r.url())&&r.method()==='POST') ev.push(T()+' REQ '+r.url().replace(/^.*\/(functions|rest)\/v1\//,'')); });
  const b=page.getByRole('button',{name:'Try again'}); ev.push(T()+' click Try again'); await b.click();
  for(let i=0;i<100;i++){ await page.waitForTimeout(1000); const t=await L.text(page,5000); if(/Needs assigning|Approve and send|could not be made/.test(t)&&!/Making a draft/.test(t)) break; }
  log('settled after '+Math.round((Date.now()-t0)/1000)+' s'); await L.shot(page,q.get('id')||'retry','01'); log((await L.text(page,1500)).split('\n').slice(0,14).join(' | ')); log(ev.join('\n'));
}
