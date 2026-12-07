import * as H from './h2.mjs';
export default async function({coach:page,L,log,q}){ const kid=q.get('k')||'Kiara Q58 Test';
  await H.tab(page,'Students'); const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{});
  log((await H.text(page,1800)).replace(/\n/g,' | '));
  await page.getByRole('button',{name:'View profile for '+kid,exact:true}).click(); await page.waitForTimeout(2500);
  log((await H.text(page,5000)).replace(/\n/g,' | ')); log(JSON.stringify(await H.btns(page))); await H.shot(page,'setup','profile');
}
