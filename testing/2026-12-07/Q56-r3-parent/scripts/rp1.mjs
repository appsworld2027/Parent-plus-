import {api} from './lib5.mjs';
export default async function({parent:page,L,log}){
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Close'}).first().click().catch(()=>{});
  await page.getByRole('button',{name:'Report conversation'}).click(); await page.waitForTimeout(1500);
  const t=await L.text(page,12000); const a=t.indexOf('Report conversation'); log(t.slice(a,a+600).replace(/\n+/g,' / ')); log(JSON.stringify(await page.locator('input,textarea,select,[role=radio],[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>[e.tagName,e.getAttribute('aria-label'),e.maxLength]))));
  await L.shot(page,'parent-prd-trace-X-222','01-report-form'); await L.shot(page,'parent-prd-trace-X-226','01-report-form');
  const LINK='ca85a98e-2a77-4c35-bff5-3163bc09dcaf';
  for(const [l,txt] of [['1 char','x'],['300 chars','y'.repeat(300)],['301 chars','z'.repeat(301)],['blank','   ']]){ const r=await api(page,'POST','/rest/v1/rpc/submit_family_thread_report',{target_link:LINK,reason_in:txt,request_key_in:crypto.randomUUID?.()||'00000000-0000-4000-8000-'+String(Math.random()).slice(2,14)}); log('report '+l+': '+r.status+' '+r.body.slice(0,140)); }
}
