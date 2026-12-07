import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  const P='coach-plus-class-share-'; const txt=async()=>(await page.getByTestId('class-close-kit').innerText()).replace(/\n+/g,' | ');
  await openAtt(page,L);
  // SC-020 save fails then retry
  await openAtt(page,L); await page.getByTestId('notice-row').first().waitFor({timeout:20000}); const rows=(await page.getByTestId('notice-row').allInnerTexts()).map(x=>x.split('\n')[0]); log('rows '+rows.join(','));
  const who=rows[0];
  await page.getByRole('button',{name:`${who}: Joined in`}).click(); await page.getByRole('button',{name:`${who}: Focused well`}).click();
  let fail=true; await page.route(/rest\/v1\/observations/,r=>(fail&&r.request().method()!=='GET')?r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}):r.continue());
  await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000);
  const m1=(await page.getByText(/could not be saved/).allInnerTexts()).join('/'); log('SC-020 fail msg: '+m1+' pressed kept='+await page.getByRole('button',{name:`${who}: Joined in`}).getAttribute('aria-pressed'));
  await page.getByText(/could not be saved/).scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-020','01-fail-keeps-taps'); 
  fail=false; await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000); log('SC-020 retry msg: '+(await page.getByText(/private note/).allInnerTexts()).join('/'));
  await page.getByText(/private note/).first().scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-020','02-retry-saved'); await page.unroute(/rest\/v1\/observations/);
}
