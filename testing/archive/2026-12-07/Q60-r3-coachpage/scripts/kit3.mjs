import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  const P='coach-plus-class-share-'; const txt=async()=>(await page.getByTestId('class-close-kit').innerText()).replace(/\n+/g,' | ');
  await openAtt(page,L);
  // SC-050 draft
  await page.getByRole('button',{name:'Topic: Warm-up'}).click(); await page.getByRole('button',{name:'Topic: Practice'}).click();
  await page.getByRole('button',{name:'Draft update',exact:true}).click(); await page.waitForTimeout(800);
  const v=await page.getByLabel('Class update text').inputValue(); log('SC-050 draft="'+v+'" msg='+(await page.getByText(/Draft ready/).count()));
  await page.getByLabel('Class update text').scrollIntoViewIfNeeded(); for(const id of ['SC-050','SC-050-V2']) await L.shot(page,P+id,'01-draft');
  // SC-010 lookup fails
  await page.route(/rest\/v1\/observation(s|_recipients)\?/,r=>r.request().method()==='GET'?r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}):r.continue());
  await openAtt(page,L); const t=await txt(); log('SC-010 '+/Could not pick children/.test(t)+' draftBtn='+await page.getByRole('button',{name:'Draft update'}).count());
  await page.getByText(/Could not pick children/).scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-010','01-lookup-fails');
  await page.getByRole('button',{name:'Draft update',exact:true}).click(); await page.waitForTimeout(600); log('SC-010 group update still drafts: '+(await page.getByLabel('Class update text').inputValue()).slice(0,60));
  await L.shot(page,P+'SC-010','02-group-update-works'); await page.unroute(/rest\/v1\/observation(s|_recipients)\?/);
  // SC-020 save fails then retry
  await openAtt(page,L); const rows=(await page.getByTestId('notice-row').allInnerTexts()).map(x=>x.split('\n')[0]); log('rows '+rows.join(','));
  const who=rows[0];
  await page.getByRole('button',{name:`${who}: Joined in`}).click(); await page.getByRole('button',{name:`${who}: Focused well`}).click();
  let fail=true; await page.route(/rest\/v1\/observations/,r=>(fail&&r.request().method()!=='GET')?r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}):r.continue());
  await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000);
  const m1=(await page.getByText(/could not be saved/).allInnerTexts()).join('/'); log('SC-020 fail msg: '+m1+' pressed kept='+await page.getByRole('button',{name:`${who}: Joined in`}).getAttribute('aria-pressed'));
  await page.getByText(/could not be saved/).scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-020','01-fail-keeps-taps'); await L.shot(page,P+'SC-028-x','x'); 
  fail=false; await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000); log('SC-020 retry msg: '+(await page.getByText(/private note/).allInnerTexts()).join('/'));
  await page.getByText(/private note/).first().scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-020','02-retry-saved'); await page.unroute(/rest\/v1\/observations/);
}
