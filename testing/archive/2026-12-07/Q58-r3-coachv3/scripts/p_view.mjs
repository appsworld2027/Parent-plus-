import * as H from './h3.mjs';
export default async function({parent:page,L,log,q}){ await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home|Explore/}).first().waitFor({timeout:40000}); await page.waitForTimeout(4000);
  const t=await H.text(page,6000); log(t.replace(/\n/g,' | ').slice(0,1800)); log('Aarav visible: '+/Aarav/.test(t)+' ; Ria bowl visible: '+/clay bowl/.test(t)); if(q.get('id')) await H.shot(page,q.get('id'),q.get('s')||'03-parent-view'); }
