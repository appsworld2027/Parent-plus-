import {api} from './lib5.mjs';
export default async function({coach:page,L,log}){
  const LINK='ca85a98e-2a77-4c35-bff5-3163bc09dcaf';
  for(const [l,n] of [['1',1],['1000',1000],['1001',1001],['0',0]]){ const r=await api(page,'POST','/rest/v1/rpc/send_family_message',{target_link:LINK,body_in:n?'c'.repeat(n):''}); log('coach API body '+l+': '+r.status+' '+r.body.slice(0,120)); }
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  const box=page.getByLabel('Message',{exact:true}); await box.fill('k'.repeat(1001)); log('coach textarea length after typing 1001: '+(await box.inputValue()).length); await box.scrollIntoViewIfNeeded(); await L.shot(page,'parent-prd-trace-X-204','coach-ui-1001-typed');
}
