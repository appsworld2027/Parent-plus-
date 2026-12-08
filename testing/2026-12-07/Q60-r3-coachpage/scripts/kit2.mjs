import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  await openAtt(page,L); const P='coach-plus-class-share-';
  const tap=(c,t)=>page.getByRole('button',{name:`${c}: ${t}`,exact:true}).click();
  await tap('Li Wei','Focused well'); await tap('Ria','Needed a little help');
  await tap('Aarav','Joined in'); await tap('Aarav','Joined in');
  log('double tap pressed='+await page.getByRole('button',{name:'Aarav: Joined in'}).getAttribute('aria-pressed'));
  const sv=page.getByRole('button',{name:'Save notes'}); 
  // none tapped: aarav only has none -> only 2 pending
  for(const t of ['Needed a little help','Focused well','Helped a friend','Tried something new','Joined in']) await tap('Aarav',t);   // reverse order on purpose
  await sv.scrollIntoViewIfNeeded(); for(const id of ['SC-015','SC-016','SC-017']) await L.shot(page,P+id,'01-taps');
  await sv.click(); await page.waitForTimeout(4500);
  log('msg '+(await page.getByText(/private note/).allInnerTexts()).join('/'));
  await page.getByText(/private note/).first().scrollIntoViewIfNeeded();
  for(const id of ['SC-015','SC-016','SC-017','SC-015-V2','SC-016-V2','SC-017-V2']) await L.shot(page,P+id,'02-saved');
  log('rows after: '+(await page.getByTestId('notice-row').allInnerTexts()).map(x=>x.replace(/\n/g,' ').slice(0,30)).join(' | '));
}
