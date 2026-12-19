export default async function({page,L,log}){
  const p=page;
  await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(2000); const sb=p.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{}); await p.waitForTimeout(600);
  const reqs=[]; await p.route('**/rest/v1/**',r=>{ if(r.request().method()==='GET'){ reqs.push(r.request().url().split('/rest/v1/')[1].split('?')[0]); return r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'});} return r.continue(); });
  await p.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await p.waitForTimeout(5000);
  const b=p.getByRole('button',{name:'Prepare December 2026 report',exact:true}); log('prepare btn count '+await b.count());
  if(await b.count()){ await b.click(); await p.waitForTimeout(6000); const t=(await L.text(p,3000)).replace(/\n/g,' | '); const i=t.indexOf('Classes:'); log('REPORT UNDER FAULT: '+(i>=0?t.slice(i-60,i+300):'no report text; ')+' ## ERRTEXT: '+(t.match(/[^|]*(could not|Could not|try again|Try again|Reference)[^|]*/g)||[]).join(' // ').slice(0,400)); }
  else log('PROFILE UNDER FAULT: '+(await L.text(p,1500)).replace(/\n/g,' | ').slice(0,500));
  log('failed reads: '+JSON.stringify([...new Set(reqs)])); await L.shot(p,'monthly-progress-report-X-011','01-report-under-fault');
  await p.unroute('**/rest/v1/**');
}
