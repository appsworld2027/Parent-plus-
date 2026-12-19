import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  await H.freshPost(page); const ta=()=>page.getByLabel('Observation text'); const save=page.getByRole('button',{name:'Save feedback',exact:true});
  const pick=async()=>{ await page.getByLabel('Feedback batch').selectOption({label:'Q58 Clay Juniors'}); await page.waitForTimeout(800); await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(400); await page.getByText('Ria Q58 Test',{exact:true}).first().click(); };
  await pick(); await ta().fill('Q58 resilience post text');
  // recovery first: reload with unsaved text
  await page.waitForTimeout(1500); await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.tab(page,'Post'); let t=await H.text(page,9000); log('after reload: '+t.split('\n').filter(l=>/draft|Resume|device/i.test(l)).slice(0,4).join(' | ')); await H.shot(page,'coach-v3-post-contract-Q7-016','01-after-reload-draft-offer'); 
  await page.getByRole('button',{name:'Resume observation draft'}).click().catch(()=>{}); await page.waitForTimeout(1500); log('resumed text="'+(await ta().inputValue().catch(()=>'?'))+'"'); await H.shot(page,'coach-v3-post-contract-Q7-016','02-resumed');
  // resilience: abort the save
  await page.route(/supabase\.co\/(rest|rpc)\//,r=>r.request().method()==='POST'?r.abort('internetdisconnected'):r.continue());
  await save.click(); await page.waitForTimeout(3500); log('offline save: '+await H.flash(page)+' ; text kept='+(await ta().inputValue())); await H.shot(page,'coach-v3-post-contract-Q7-007','01-offline-save'); await H.shot(page,'coach-v3-schedule-post-Q7-008','00-offline-note');
  await page.unroute(/supabase\.co\/(rest|rpc)\//);
  // double tap save online
  const posts=[]; page.on('request',r=>{ if(r.method()==='POST'&&/observation/.test(r.url())) posts.push(r.url().replace(/^https:\/\/[^/]+/,'').slice(0,50)); });
  await save.dblclick(); await page.waitForTimeout(5000); log('double tap: POSTs='+posts.join(',')+' ; '+await H.flash(page)); await H.shot(page,'coach-v3-post-contract-Q7-012','01-double-tap');
  const t2=await H.text(page,20000); log('history entries with text: '+((t2.match(/Q58 resilience post text/g)||[]).length));
}
