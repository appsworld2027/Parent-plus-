import * as H from './h5.mjs';
export default async function({parent:page,L,log,q}){ await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home|Explore/}).first().waitFor({timeout:40000}); await page.waitForTimeout(3000);
  const box=page.getByLabel('Message',{exact:true}).first(); await box.scrollIntoViewIfNeeded().catch(()=>{}); await box.fill(q.get('t')||'Hello coach, Ria Q58 Test will be late on Thursday. Thank you!'); await page.getByRole('button',{name:'Send message',exact:true}).click(); await page.waitForTimeout(3500);
  log((await H.text(page,15000)).split('\n').filter(l=>/sent|could not|Q58 Test will|Message/i.test(l)).slice(0,5).join(' | ')); }
