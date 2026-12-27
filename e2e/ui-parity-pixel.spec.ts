import {test} from '@playwright/test';
import {backend,login} from './support/backend';
import {openFees,rowOf} from './support/feesV3';
import {resolve} from 'node:path';
// Capture only (Track N, 2 Dec 2026): fresh current-app and V3 PNGs for the pixel diff (scripts/ui-pixel-diff.py).
// Run: UI_PARITY=1 npx playwright test e2e/ui-parity-pixel.spec.ts --workers=1 ; then python3 scripts/ui-pixel-diff.py
// Guarded by a plain conditional (no test.skip/only/fixme). 390x844, scale 1, fixture backend, fictional data.
const out='docs/product/coach-plus/ui-parity/px';
if(process.env.UI_PARITY){
  test.use({viewport:{width:390,height:844},deviceScaleFactor:1});
  // Remove dynamic dev-only chrome before each shot: the sign-in toast, the Expo dev-tools bolt and the blinking caret.
  const settle=async(page:import('@playwright/test').Page)=>{
    await page.addStyleTag({content:'*{caret-color:transparent!important;animation:none!important;transition:none!important}'});
    await page.evaluate(()=>{
      document.querySelectorAll('[role="status"],[data-testid="toast"]').forEach(e=>{if(/Signed in/i.test(e.textContent||''))(e as HTMLElement).style.visibility='hidden';});
      document.querySelectorAll('[data-expo-dev-menu-button],[aria-label*="dev" i],#expo-dev-plugins').forEach(e=>((e as HTMLElement).style.visibility='hidden'));
    });
    await page.waitForTimeout(500);
  };
  const V3=[['today','today'],['schedule','schedule'],['post','post'],['students','students'],['student-s0','student:s0'],['fees','fees'],['inv-i0','inv:i0'],['more','more']] as const;
  test('px: V3 reference',async({page})=>{
    await page.goto('file://'+resolve('docs/product/coach-plus/prototype/coach-plus-prototype.html'));
    for(const [n,v] of V3){
      await page.evaluate(`(()=>{const b=document.createElement('button');b.dataset.cov=${JSON.stringify(v)};document.body.appendChild(b);b.click();b.remove()})()`);
      await page.locator('#phone').screenshot({path:`${out}/v3-${n}.png`});
    }
  });
  test('px: current app owner screens',async({page})=>{
    await backend(page,{academy:true,readyClass:true});await login(page);
    await page.waitForTimeout(4500); // let the Signed in toast auto-dismiss (4 s)
    const shot=async(n:string)=>{await settle(page);await page.screenshot({path:`${out}/cur-${n}.png`});};
    await shot('today');
    for(const t of ['Schedule','Post','Students']){await page.getByRole('tab',{name:t==='Post'?'Collect Feedback':t,exact:true}).click();await shot(t.toLowerCase());}
    await page.getByRole('button',{name:/View profile for/}).first().click();await shot('student-s0');
    await page.getByRole('button',{name:'Menu',exact:true}).click();await shot('more');
  });
  test('px: current app fees and invoice',async({page})=>{
    await openFees(page);await page.waitForTimeout(4500);
    const shot=async(n:string)=>{await settle(page);await page.screenshot({path:`${out}/cur-${n}.png`});};
    await shot('fees');
    await rowOf(page,'Fictional Vihaan').click();await page.waitForTimeout(600);await shot('inv-i0');
  });
}
