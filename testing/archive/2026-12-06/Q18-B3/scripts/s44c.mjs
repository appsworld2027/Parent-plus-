import {open,BASE,shot,texts,signin,menu} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Support and safety'); await page.waitForTimeout(4000);
const sec=async()=>((await texts(page)).match(/Support and safety cases.*?Report a problem/)||[''])[0];
const ID='support-cases-V4-S-44';
// FIXTURE (stated reason): the real alert succeeded; to see the failed-alert branch, the RPC response is rewritten to alert=failed after the real save.
await page.route('**/rpc/open_support_case_v2',async route=>{const r=await route.fetch(); const j=await r.json(); j.alert='failed'; delete j.reference; await route.fulfill({response:r,json:j});});
await page.getByLabel('Case summary').fill('Q25 fixture: alert failure check');
await page.getByText('safety',{exact:true}).click();
if(/Urgency: normal/.test(await sec())) await page.getByText(/Urgency: normal/).click();
await page.getByRole('button',{name:'Add case',exact:true}).click(); await page.waitForTimeout(4000);
console.log('FAILED-ALERT',await sec()); await shot(page,ID,'05-alert-failed-callnow');
// close all cases (cleanup)
for(let i=0;i<5;i++){const b=page.getByRole('button',{name:'No action needed'}).first(); if(!(await b.count()))break; await b.click(); await page.waitForTimeout(2500);}
console.log('AFTER CLEANUP',await sec()); await shot(page,'support-cases-Q25-cleanup','01-closed');
console.log(JSON.stringify(log)); await browser.close();
