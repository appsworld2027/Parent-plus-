import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  await openAtt(page,L);
  for(const n of ['Aarav','Kiara','Ria']) await page.getByRole('radio',{name:`${n}: present`,exact:true}).click();
  await page.getByRole('button',{name:/Save attendance to class/}).click(); await page.waitForTimeout(5000);
  log('kit '+await page.getByText('One-minute class close').count()+' rows '+(await page.getByTestId('notice-row').allInnerTexts()).map(x=>x.split('\n')[0]).join(','));
  await page.getByTestId('class-close-kit').scrollIntoViewIfNeeded(); await L.shot(page,'setup','09-new1-kit');
}
