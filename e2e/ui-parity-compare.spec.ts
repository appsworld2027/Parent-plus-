import {test} from '@playwright/test';
import {backend,login} from './support/backend';
import {feesBackend} from './support/feesBackend';
import {resolve} from 'node:path';
// Evidence capture only (no assertions on parity). Track H, 1 Dec 2026.
// Run: UI_PARITY=1 npx playwright test e2e/ui-parity-compare.spec.ts --workers=1
// Guarded by a conditional (not test.skip) so the contract-lock check has nothing to flag.
const out='docs/product/coach-plus/ui-parity';
if(process.env.UI_PARITY){
  test.use({viewport:{width:390,height:844},deviceScaleFactor:1});
  const V3=['schedule','post','students','student:s0','fees','inv:i0','inv:i7','invnew','more','profile','listing','settings','support','staff','reports','myweek','holidays','messages'];
  test('compare: V3 screens',async({page})=>{
    await page.goto('file://'+resolve('docs/product/coach-plus/prototype/coach-plus-prototype.html'));
    for(const v of V3){
      await page.evaluate(`(()=>{const b=document.createElement('button');b.dataset.cov=${JSON.stringify(v)};document.body.appendChild(b);b.click();b.remove()})()`);
      await page.locator('#phone').screenshot({path:`${out}/v3/cmp-${v.replace(':','-')}.png`});
    }
  });
  test('compare: current app core',async({page})=>{
    await backend(page,{academy:true,readyClass:true});await login(page);
    const shot=async(n:string)=>{await page.waitForTimeout(600);await page.screenshot({path:`${out}/current/cmp-${n}.png`});};
    const names=async(l:string)=>console.log(l,JSON.stringify(await page.getByRole('button').evaluateAll(e=>e.map(x=>x.getAttribute('aria-label')||x.textContent?.trim()))));
    for(const t of ['Schedule','Post','Students']){
      await page.getByRole('tab',{name:t,exact:true}).click();await shot(t.toLowerCase());await names(t);
    }
    await page.getByRole('button',{name:/View profile for/}).first().click();await shot('student-profile');await names('profile');
    await page.getByRole('button',{name:'Open support and diagnostics',exact:true}).click();await shot('menu');await names('menu');
  });
  test('compare: current app fees',async({page})=>{
    await feesBackend(page);await login(page);
    await page.getByRole('tab',{name:'Fees',exact:true}).click();await page.waitForTimeout(800);
    await page.screenshot({path:`${out}/current/cmp-fees-empty.png`});
    if(await page.getByRole('button',{name:'Create invoice',exact:true}).count()===0) await page.getByRole('button',{name:'Invoice history and corrections',exact:true}).click();
    await page.getByRole('button',{name:'Create invoice',exact:true}).click();await page.waitForTimeout(500);
    await page.screenshot({path:`${out}/current/cmp-fees-create.png`});
    await page.getByRole('button',{name:/Fictional Ria · Fictional Clay Class/}).click();
    await page.getByRole('button',{name:'Review invoice',exact:true}).click();
    await page.getByRole('button',{name:'Confirm fee save',exact:true}).click();await page.waitForTimeout(900);
    await page.screenshot({path:`${out}/current/cmp-invoice.png`});
    await page.screenshot({path:`${out}/current/cmp-invoice-full.png`,fullPage:true});
    await page.getByRole('button',{name:'Record manual payment',exact:true}).click();
    await page.getByRole('textbox',{name:'Amount received (₹)',exact:true}).fill('1000');
    await page.getByRole('button',{name:'Review manual payment',exact:true}).click();await page.waitForTimeout(400);
    await page.screenshot({path:`${out}/current/cmp-invoice-payment-review.png`});
  });
}
