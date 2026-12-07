export default async function({page,L,log}){
  const tap=(c,t)=>page.getByRole('button',{name:`${c}: ${t}`,exact:true}).click();
  const P='coach-plus-class-share-';
  await tap('Aarav','Joined in'); await tap('Esha','Tried something new'); await tap('Kiara','Helped a friend');
  log('aria-pressed Aarav joined: '+await page.getByRole('button',{name:'Aarav: Joined in'}).getAttribute('aria-pressed'));
  await page.getByRole('button',{name:'Save notes'}).scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-012','01-taps-before-save');
  await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000);
  const msg=(await page.getByText(/private note/).allInnerTexts()).join('/'); log('msg: '+msg);
  await page.getByText(/private note/).first().scrollIntoViewIfNeeded();
  for(const id of ['SC-012','SC-013','SC-014','SC-012-V2','SC-013-V2','SC-014-V2']) await L.shot(page,P+id,'02-saved-notes');
}
