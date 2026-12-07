export default async function({page,L,log}){
  const mark=async(n,s)=>page.getByRole('radio',{name:`${n}: ${s}`,exact:true}).click();
  log('kit before save: '+await page.getByText('One-minute class close').count());
  await L.shot(page,'coach-plus-class-share-SC-001','01-kit-hidden-before-save'); await L.shot(page,'coach-plus-class-share-SC-004','01-no-kit-unsaved');
  for(const n of ['Aarav','Esha','Kiara','Li Wei','Ria']) await mark(n,'present'); await mark('Dev','absent'); await mark('Farid','excused');
  log('kit with unsaved marks: '+await page.getByText('One-minute class close').count());
  await page.getByRole('button',{name:/Save attendance to class/}).click(); await page.waitForTimeout(5000);
  log('kit after save: '+await page.getByText('One-minute class close').count());
  const kit=page.getByTestId('class-close-kit'); await kit.scrollIntoViewIfNeeded().catch(()=>{});
  await L.shot(page,'coach-plus-class-share-SC-001','02-kit-after-save');
  log((await kit.innerText().catch(()=>'nokit')).replace(/\n+/g,' | ').slice(0,1500));
  log('rows: '+(await page.getByTestId('notice-row').allInnerTexts()).map(x=>x.split('\n')[0]).join(','));
}
