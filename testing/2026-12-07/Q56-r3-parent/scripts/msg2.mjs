import {api} from './lib5.mjs';
export default async function({parent:page,coach,L,log,q}){
  const link='ca85a98e-2a77-4c35-bff5-3163bc09dcaf'; const res=[];
  for(let i=2;i<=62;i++){ const r=await api(page,'POST','/rest/v1/rpc/send_family_message',{target_link:link,body_in:`Q56 rate-limit probe ${i}`}); res.push([i,r.status,r.status>=300?r.body.slice(0,160):'']); if(r.status>=300) break; }
  log('sent until: '+JSON.stringify(res[res.length-1])+' ok count='+res.filter(x=>x[1]<300).length+' (plus 1 earlier)');
  // other side (coach) can still send
  const c=await api(coach,'POST','/rest/v1/rpc/send_family_message',{target_link:link,body_in:'Q56 coach reply after parent hit the limit'}); log('coach send status '+c.status+' '+c.body.slice(0,120));
  // 62nd from parent again
  const r2=await api(page,'POST','/rest/v1/rpc/send_family_message',{target_link:link,body_in:'one more'}); log('parent again '+r2.status+' '+r2.body.slice(0,160));
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(3500);
  const box=page.getByLabel('Message',{exact:true}); await box.fill('Q56 UI 62nd try'); await page.getByRole('button',{name:'Send message'}).first().click(); await page.waitForTimeout(3000);
  const t=await L.text(page,12000); const a=t.indexOf('Messages with'); log('UI: '+(await L.lines(page,/too many|limit|could not|hour/i,12000)).slice(0,3).join(' | ')); await box.scrollIntoViewIfNeeded(); await L.shot(page,'parent-messages-SC-010','01-61st-refused');
}
