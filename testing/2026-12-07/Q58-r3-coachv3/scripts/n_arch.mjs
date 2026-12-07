import * as H from './h2.mjs';
export default async function({coach:page,L,log,q}){
  await page.getByRole('button',{name:'Archive Kiara Q58 Test'}).click(); await page.waitForTimeout(1500);
  log((await H.text(page,9000)).split('\n').filter(l=>/archiv|Confirm|Cancel|sure/i.test(l)).join(' | ')); log(JSON.stringify((await H.btns(page)).filter(b=>/arch|confirm|cancel|keep/i.test(b))));
  await H.shot(page,'setup','archive-prompt');
}
