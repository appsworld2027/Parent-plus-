import * as H from './h5.mjs';
export default async function({pages,L,log,q}){ const page=pages.coach2; const kid=q.get('k'), txt=q.get('t'), id=q.get('id')||'setup';
  await H.freshPost(page); await page.getByLabel('Feedback batch').selectOption({label:'Q58 Solo Batch'}); await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(600); await page.getByText(kid,{exact:true}).first().click();
  await page.getByLabel('Observation text').fill(txt); await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(2500);
  await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click();
  await page.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await page.waitForTimeout(4000);
  log(kid+': '+(await H.text(page,9000)).split('\n').filter(l=>/shared|could not|held/i.test(l)).slice(0,3).join(' | ')); }
