import * as H from './h3.mjs';
export default async function({coach:page,L,log,q}){
  const y=new Date(Date.now()-86400e3+5.5*3600e3).toISOString().slice(0,10); const st={};
  await H.tab(page,'Today'); log('archived Kiara only (real data): '+await H.waitNeeds(page)); await H.shotAt(page,'coach-needs-you-SC-008','01-archived-kiara-2-children','2 children need feedback');
  await page.route(/\/rest\/v1\/students/,async r=>{ const res=await r.fetch(); const b=await res.text(); try{ for(const s of JSON.parse(b)) st[s.name]=s.id; }catch{} await r.fulfill({response:res,body:b}); });
  await page.route(/\/rest\/v1\/enrolments/,async r=>{ const res=await r.fetch(); let b=await res.text(); try{ const j=JSON.parse(b); for(const e of j) if(e.student_id===st['Aarav Q58 Test']) e.ends_on=y; b=JSON.stringify(j);}catch{} await r.fulfill({response:res,body:b}); });
  await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  log('students seen '+Object.keys(st).join(',')); log('Aarav enrolment ended (response rewritten ends_on='+y+'): '+await H.waitNeeds(page)); await H.shotAt(page,'coach-needs-you-SC-008','02-ended-enrolment-and-archived-only-ria','1 child needs feedback');
  await page.unroute(/\/rest\/v1\/enrolments/); await page.unroute(/\/rest\/v1\/students/); 
}
