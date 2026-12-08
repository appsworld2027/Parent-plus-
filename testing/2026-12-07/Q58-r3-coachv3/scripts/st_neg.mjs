import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  const id='coach-v3-screens-Q7-001';
  await H.students(page); await page.getByRole('button',{name:'Add a student',exact:true}).click().catch(()=>{}); await page.waitForTimeout(700);
  const nm=page.getByLabel('Student name',{exact:true}), sv=page.getByRole('button',{name:'Save student',exact:true}); const m=async()=>(await H.text(page,9000)).split('\n').filter(l=>/saved|up to 100|Enter|could not|required|Choose|email|valid/i.test(l)).slice(0,3).join(' | ');
  await nm.fill(''); await sv.click(); await page.waitForTimeout(1200); log('empty name: '+await m()); await H.shot(page,id,'01-empty-name');
  await nm.fill('   '); await sv.click(); await page.waitForTimeout(1200); log('spaces name: '+await m());
  log('fields: '+JSON.stringify((await H.btns(page)).filter(b=>/email|phone|guardian|age|date|birth/i.test(b))));
  const em=page.getByLabel(/email/i).first(); if(await em.count()){ await nm.fill('Valid Name Test'); await em.fill('not-an-email'); await sv.click(); await page.waitForTimeout(1500); log('bad email: '+await m()); await H.shot(page,id,'02-bad-email'); }
  const ph=page.getByLabel(/phone/i).first(); if(await ph.count()){ await ph.fill('abc'); await sv.click(); await page.waitForTimeout(1500); log('bad phone: '+await m()); await H.shot(page,id,'03-bad-phone'); }
  // resilience: offline save
  await em.fill('').catch(()=>{}); await ph.fill('').catch(()=>{}); await nm.fill('Offline Kid Test'); await page.route(/supabase\.co\/(rest|rpc)\//,r=>r.request().method()==='POST'?r.abort('internetdisconnected'):r.continue());
  await sv.click(); await page.waitForTimeout(3500); log('offline: '+await m()+' | name kept='+await nm.inputValue()); await H.shot(page,'coach-v3-screens-Q7-005','01-offline-student-save'); await page.unroute(/supabase\.co\/(rest|rpc)\//);
  await sv.click(); await page.waitForTimeout(3000); log('retry: '+await m()); await H.shot(page,'coach-v3-screens-Q7-005','02-retry');
  // recovery: type then reload
  await page.getByRole('button',{name:'Add a student',exact:true}).click().catch(()=>{}); await page.waitForTimeout(500); await nm.fill('Unsaved Typing Test'); await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.students(page); await page.getByRole('button',{name:'Add a student',exact:true}).click().catch(()=>{}); await page.waitForTimeout(600); log('after reload name field="'+await nm.inputValue()+'"'); await H.shot(page,'coach-v3-screens-Q7-011','01-after-reload');
}
