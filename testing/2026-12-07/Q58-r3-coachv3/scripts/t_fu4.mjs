import * as H from './h4.mjs';
export default async function({coach:page,L,log,q}){
  await H.toToday(page); await H.waitNeeds(page);
  const title=page.getByLabel('Follow-up title',{exact:true}), due=page.getByLabel('Follow-up due date',{exact:true}), add=page.getByRole('button',{name:'Add follow-up',exact:true});
  const cnt=async()=>((await H.text(page,15000)).match(/Q58 resilience fu/g)||[]).length;
  const pat=/\/rest\/v1\/(followups|follow_ups|coach_followups)|\/rpc\/.*follow/;
  const seen=[]; page.on('request',r=>{ if(r.method()==='POST'&&/supabase/.test(r.url())) seen.push(r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)); });
  await title.fill('Q58 resilience fu'); await due.fill('2026-12-22');
  await page.route(/supabase\.co\/(rest|rpc)\//,r=>r.request().method()==='POST'?r.abort('internetdisconnected'):r.continue());
  await add.click(); await page.waitForTimeout(3000);
  const t=await H.text(page,15000); log('offline save: '+t.split('\n').filter(l=>/could not|try again|offline|connection|failed|Reference/i.test(l)).slice(0,3).join(' | ')+' ; rows with title='+await cnt()+' ; title field kept='+await title.inputValue());
  await H.shotAt(page,'coach-v3-nav-today-Q7-004','01-offline-save-error','Add follow-up',{exact:true}); await H.shot(page,'coach-v3-topbar-today-tiles-Q7-005','01-offline-save-error');
  await page.unroute(/supabase\.co\/(rest|rpc)\//);
  await add.click(); await page.waitForTimeout(3000); log('retry online: rows='+await cnt()+' ; '+seen.join(','));
  await H.shotAt(page,'coach-v3-nav-today-Q7-004','02-retry-saved','Follow-ups',{exact:true}); 
  // recovery: type then reload
  await title.fill('Q58 unsaved typing'); await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.waitNeeds(page); log('after reload: title field="'+await title.inputValue()+'" ; saved row kept='+await cnt()); await H.shotAt(page,'coach-v3-nav-today-Q7-007','01-after-reload','Add follow-up',{exact:true}); await H.shot(page,'coach-v3-topbar-today-tiles-Q7-009','01-after-reload');
}
