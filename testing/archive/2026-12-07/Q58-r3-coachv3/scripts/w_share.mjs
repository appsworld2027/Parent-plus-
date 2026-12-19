import * as H from './h3.mjs';
export default async function({coach:page,L,log,q}){ const kid=q.get('k'), txt=q.get('t'), id=q.get('id')||'setup';
  await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.tab(page,'Post'); const d=page.getByRole('button',{name:'Discard device observation draft'}); if(await d.count()){ await d.click(); await page.getByRole('button',{name:'Remove device draft'}).click(); await page.waitForTimeout(800); }
  await page.getByLabel('Feedback batch').selectOption({label:'Q58 Clay Juniors'}); await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(600); await page.getByText(kid,{exact:true}).first().click();
  await page.getByLabel('Observation text').fill(txt); await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(2500);
  await H.shotAt(page,id,'01-coach-review-share','I reviewed');
  await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click();
  await page.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await page.waitForTimeout(4000);
  log((await H.text(page,9000)).split('\n').filter(l=>/shared|could not|held|approved|Shared/i.test(l)).slice(0,6).join(' | ')); await H.shot(page,id,'02-coach-shared');
}
