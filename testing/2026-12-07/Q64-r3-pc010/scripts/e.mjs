import fs from 'node:fs'; import * as L from './lib.mjs';
const log=(...a)=>console.log(...a); const sh=L.shared(); const ID='trial-requests-X-001';
const {browser,ctx,page}=await L.open(); page.setDefaultTimeout(30000);
const ev=[]; page.on('request',r=>{ if(/rpc\/|visitor_requests/.test(r.url())&&r.method()!=='OPTIONS') ev.push(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,90)+' '+(r.postData()||'').slice(0,100)); });
page.on('response',r=>{ if(/rpc\/mark/.test(r.url())) ev.push('RESP '+r.status()); });
await page.addInitScript(()=>{ window.__nav=[]; const o=window.open; window.open=(u,...a)=>{ window.__nav.push('open '+u); return null; }; });
ctx.on('page',p=>ev.push('NEWPAGE '+p.url()));
await L.signInPw(page,sh.coach.email,sh.coach.password,'coach');
await L.menu(page,'Trials'); await page.waitForTimeout(3500);
const seen=page.getByRole('button',{name:'Mark q64 Seen Kiara Test as seen'}); await seen.scrollIntoViewIfNeeded(); await L.shot(page,ID,'05a-before-seen'); ev.length=0;
await seen.click(); await page.waitForTimeout(6000);
log(ev.join('\n'));
const t2=await L.text(page,200000); const k=t2.indexOf('q64 Seen Kiara Test'); log('Kiara row:',t2.slice(Math.max(0,k-12),k+260).replace(/\n+/g,' | '));
log('alerts',JSON.stringify(await page.locator('[role=alert]').allInnerTexts()));
await page.getByText('q64 Seen Kiara Test',{exact:false}).first().scrollIntoViewIfNeeded(); await L.shot(page,ID,'05-regression-seen');
// call
ev.length=0; await page.getByRole('button',{name:'Call q64 Seen Kiara Test'}).click({noWaitAfter:true}).catch(e=>log('callerr',e.message.slice(0,80))); await page.waitForTimeout(1500); log('call ev:',ev.join(' ; '),JSON.stringify(await page.evaluate(()=>window.__nav)),page.url().slice(0,60));
await browser.close();
