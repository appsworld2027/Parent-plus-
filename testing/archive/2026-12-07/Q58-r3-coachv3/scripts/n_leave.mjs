import * as H from './h3.mjs';
export default async function({coach:page,L,log,q}){
  await H.profile(page,'Aarav Q58 Test');
  await page.getByRole('button',{name:'Leave Q58 Clay Juniors'}).click(); await page.waitForTimeout(1200);
  log((await H.text(page,9000)).split('\n').filter(l=>/leave|date|last day|confirm/i.test(l)).join(' | ')); log(JSON.stringify(await H.btns(page)).slice(0,900)); await H.shot(page,'setup','leave-prompt');
}
