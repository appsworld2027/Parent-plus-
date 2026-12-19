import * as H from './h2.mjs';
export default async function({coach:page,L,log,q}){
  await H.tab(page,'Students'); const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{});
  await page.getByRole('button',{name:'View profile for Kiara Q58 Test',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Archive Kiara Q58 Test'}).click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Confirm archive'}).click(); await page.waitForTimeout(3000);
  log((await H.text(page,1500)).replace(/\n/g,' | '));
  await H.tab(page,'Students'); const sb2=page.getByRole('button',{name:'Students',exact:true}); if(await sb2.count()) await sb2.click().catch(()=>{});
  await page.getByRole('button',{name:'View profile for Aarav Q58 Test',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Leave Q58 Clay Juniors'}).click(); await page.waitForTimeout(1200);
  log((await H.text(page,9000)).split('\n').filter(l=>/leave|date|last day|confirm/i.test(l)).join(' | ')); log(JSON.stringify(await H.btns(page)).slice(0,700)); await H.shot(page,'setup','leave-prompt');
}
