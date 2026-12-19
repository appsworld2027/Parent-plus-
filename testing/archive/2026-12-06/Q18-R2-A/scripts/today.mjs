import {open,shot,dump,STATE,BASE,text,log,saveState,net,cons} from './lib.mjs';
const R={};
const step=async(name,fn)=>{ try{ R[name]=await fn(); log('OK',name,JSON.stringify(R[name]).slice(0,600)); }catch(e){ R[name]={error:String(e).slice(0,300)}; log('ERR',name,String(e).slice(0,300)); } };
const goToday=async(page)=>{ await page.goto(BASE,{waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}); await page.waitForTimeout(4000); };
{ // 390 tour
  const {browser,ctx,page}=await open({state:STATE});
  const t0=Date.now(); await goToday(page); R.loadMs=Date.now()-t0;
  await step('today390',async()=>{ await shot(page,'coach-needs-you-X-001','01-today-390'); await shot(page,'coach-needs-you-X-001','02-today-390-full',true); return {title:await page.title(), consErrors:cons.length}; });
  await step('needsyou',async()=>{ const t=await text(page,6000); return t.match(/Needs you[\s\S]{0,200}/)?.[0]; });
  await step('topbar',async()=>{ const b=page.getByRole('button',{name:/🔔|otif|lert/}).first(); const lab=await b.getAttribute('aria-label'); await b.click(); await page.waitForTimeout(1500); await shot(page,'coach-v3-topbar-today-tiles-SC-010','01-bell-open-390'); const t=await text(page,1500); await page.keyboard.press('Escape'); return {lab,t:t.slice(0,600)}; });
  await step('tapNeedsYou',async()=>{ await goToday(page); await page.getByText(/3 children need feedback/).first().click(); await page.waitForTimeout(2500); await shot(page,'coach-needs-you-X-002','02-tap-row-390'); return (await text(page,900)); });
  await step('nav',async()=>{ await goToday(page); const tabs=await page.getByRole('tab').allInnerTexts(); await shot(page,'coach-v3-nav-today-SC-013','01-tabs-390'); const bb=[]; for(const n of ['Today','Schedule','Post','Students','Fees']){ const box=await page.getByRole('tab',{name:n,exact:true}).boundingBox(); bb.push([n,box]); } return {tabs,bb}; });
  await step('students',async()=>{ await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(3000); await shot(page,'coach-v3-screens-SC-002','01-students-390'); return (await text(page,700)); });
  await step('brand',async()=>{ const found=[]; for(const n of ['Today','Schedule','Post','Students','Fees']){ await page.getByRole('tab',{name:n,exact:true}).click(); await page.waitForTimeout(2500); const t=await page.locator('body').innerText(); if(/Parent Plus Coach/i.test(t)) found.push(n); if(n==='Post') await shot(page,'core-feedback-observations-X-002','01-post-390'); } return {found,title:await page.title()}; });
  await step('menu',async()=>{ await page.getByRole('button',{name:/☰|Menu|support and diagnostics/i}).first().click(); await page.waitForTimeout(2000); await shot(page,'core-shell-diagnostics-X-002','01-menu-390'); return (await text(page,2500)); });
  await saveState(ctx,page); await browser.close();
}
{ // 1280
  const {browser,ctx,page}=await open({state:STATE,size:[1280,800]});
  await step('today1280',async()=>{ await goToday(page); await shot(page,'coach-needs-you-X-001','03-today-1280'); return 'ok'; });
  await saveState(ctx,page); await browser.close();
}
{ // device in UTC+14 (Kiritimati) while academy is Asia/Kolkata
  const {browser,ctx,page}=await open({state:STATE,tz:'Pacific/Kiritimati'});
  await step('tz',async()=>{ await goToday(page); await shot(page,'coach-needs-you-X-010','01-device-utc14-390'); const t=await text(page,4000); return {head:t.slice(0,200),classes:t.match(/Today’s classes[\s\S]{0,80}/)?.[0], device:await page.evaluate(()=>new Date().toString())}; });
  await saveState(ctx,page); await browser.close();
}
{ // feedback load fails (observations) -> Needs you partial error
  const {browser,ctx,page}=await open({state:STATE});
  await page.route(/rest\/v1\/(observations|observation_recipients)/,r=>r.abort('failed'));
  await step('nyFeedbackFail',async()=>{ await goToday(page); await page.waitForTimeout(3000); await shot(page,'coach-needs-you-X-008','01-feedback-load-fails-390'); const t=await text(page,5000); return {ny:t.match(/Needs you[\s\S]{0,300}/)?.[0], top:t.slice(0,150)}; });
  await page.unroute(/rest\/v1\/(observations|observation_recipients)/);
  await page.route(/rest\/v1\/(observations|observation_recipients|invoices|fee_invoices)/,r=>r.fulfill({status:500,body:'{}'}));
  await step('nyBothFail500',async()=>{ await goToday(page); await page.waitForTimeout(3000); await shot(page,'coach-needs-you-X-008','02-both-500-390'); const t=await text(page,5000); return {ny:t.match(/Needs you[\s\S]{0,300}/)?.[0], bell:t.slice(0,160)}; });
  await page.unrouteAll();
  await page.route(/rest\/v1\//,r=>r.abort('failed'));
  await step('allFail',async()=>{ await page.goto(BASE,{waitUntil:'domcontentloaded'}); await page.waitForTimeout(20000); await shot(page,'core-shell-diagnostics-X-003','01-all-rest-fail-390'); return (await text(page,1200)); });
  await page.unrouteAll();
  await step('retryAfter',async()=>{ const r=page.getByRole('button',{name:/Retry|Try again/}).first(); if(await r.count()) await r.click(); await page.waitForTimeout(8000); await shot(page,'core-shell-diagnostics-X-003','02-after-retry-390'); return (await text(page,300)); });
  await saveState(ctx,page); await browser.close();
}
dump('today',{R}); log('consoleErrors',JSON.stringify(cons).slice(0,1500)); log('net',JSON.stringify(net.filter(n=>!String(n.failed||'').includes('ERR_FAILED'))).slice(0,1500));
