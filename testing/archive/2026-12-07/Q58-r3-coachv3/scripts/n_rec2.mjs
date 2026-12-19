import * as H from './h2.mjs';
export default async function({pages,L,log,q}){ const page=pages[q.get('p')||'coach2']; const kid=q.get('k')||'Ria Q58 Test', bt=q.get('b')||'Q58 Solo Batch';
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000});
  await H.tab(page,'Post');
  const d=page.getByRole('button',{name:'Discard device observation draft'}); if(await d.count()){ await d.click(); await page.waitForTimeout(1000); await page.getByRole('button',{name:'Remove device draft'}).click(); await page.waitForTimeout(1000); }
  await page.getByLabel('Feedback batch').selectOption({label:bt}); await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(800);
  await page.getByText(kid,{exact:true}).first().click(); await page.waitForTimeout(500);
  await page.getByLabel('Observation text').fill(q.get('t')||'Ria Q58 Test coiled a smooth snake today and stayed focused.');
  await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(4000);
  log('after save: '+(await H.text(page,9000)).split('\n').filter(l=>/saved|recorded|Review and share|could not|attention/i.test(l)).slice(0,6).join(' | '));
  await H.shot(page,q.get('id')||'setup','feedback-recorded');
}
