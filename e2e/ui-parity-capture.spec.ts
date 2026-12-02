import {test} from '@playwright/test';
import {backend,login} from './support/backend';
import {resolve} from 'node:path';
// Evidence capture (not an assertion suite): V3 prototype and the app at the same 390x844 viewport.
// Run: UI_PARITY=1 npx playwright test e2e/ui-parity-capture.spec.ts --workers=1
const out='docs/product/coach-plus/ui-parity';
test.skip(!process.env.UI_PARITY,'capture only on request');
test.use({viewport:{width:390,height:844}});
const V3_VIEWS=['today','metric:upd','schedule','post','students','fees','more','profile','listing','settings','messages','trials','reports','myweek','holidays','staff','support','updates','attend:c2','class:c2','student:s0','batches','quick','path:b1','announce','followups','checkins','unwell','makeups','venues','plan','safety:b1','wrap:c2','sharekit:c2','scard:s0','infosheet','classpage','visitor','waitlist','problem','welcome','signup','forgot'];
test('capture V3',async({page})=>{
  await page.goto('file://'+resolve('docs/product/coach-plus/prototype/coach-plus-prototype.html'));
  const open=(v:string)=>page.evaluate(`(()=>{const b=document.createElement('button');b.dataset.cov=${JSON.stringify(v)};document.body.appendChild(b);b.click();b.remove()})()`);
  for(const v of V3_VIEWS){
    await open(v);
    await page.locator('#phone').screenshot({path:`${out}/v3/owner-${v.replace(':','-')}.png`});
  }
  // Coach role: fresh state, switch role through the prototype's own selector, then walk the tabs it shows.
  await page.locator('#start').click();await page.locator('#role').selectOption('Coach');
  const labels=await page.locator('#nav button').allInnerTexts();
  console.log('Coach nav tabs:',JSON.stringify(labels));
  for(const [i,l] of labels.entries()){
    await page.locator('#nav button').nth(i).click();
    await page.locator('#phone').screenshot({path:`${out}/v3/coach-${l.replace(/[^A-Za-z]/g,'').toLowerCase()}.png`});
  }
});
test('capture current app',async({page})=>{
  await backend(page,{academy:true,readyClass:true});await login(page);
  const shot=async(n:string)=>{await page.waitForTimeout(500);await page.screenshot({path:`${out}/current/${n}.png`});};
  await shot('owner-today');
  for(const t of ['Schedule','Post','Students','Fees']){
    await page.getByRole('tab',{name:t,exact:true}).click();await shot('owner-'+t.toLowerCase());
  }
  for(const [t,row] of [['Profile','Profile and verification'],['Listing','Listing']]){
    await page.getByRole('button',{name:'Open support and diagnostics',exact:true}).click();await shot('owner-menu');
    await page.getByRole('button',{name:row,exact:true}).click();await shot('owner-'+t.toLowerCase());
  }
});
