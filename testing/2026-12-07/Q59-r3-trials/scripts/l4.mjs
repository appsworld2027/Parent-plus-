export default async function({S,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); const page=S.coach.page,B=S.coachB.page;
  const body=async(p)=>(await p.locator('body').innerText()); const P='provider-listing-publish-';
  await T.toListing(page); await T.setAll(page); await T.save(page);
  // LP-05 incomplete publish
  await page.getByLabel('Location',{exact:true}).fill(''); await page.getByRole('button',{name:'Publish',exact:true}).click(); await T.idle(page);
  let t=await body(page); log('LP05: '+(t.match(/Before publishing[^\n]*/)||['none'])[0]+' | testid:'+await page.getByTestId('publish-missing').allInnerTexts()+' status='+(t.match(/\n(Draft|Published)\n/)||[])[1]); await L.shot(page,P+'X-005','01-incomplete-refused');
  // LP-05b unsaved change
  await T.setAll(page,{'Listing title':'q59 Clay classes v2'}); await page.getByRole('button',{name:'Publish',exact:true}).click(); await page.waitForTimeout(1200); t=await body(page); log('unsaved publish: '+(t.match(/Save your draft first[^\n]*/)||['none'])[0]);
  // LP-04 save, second device
  let r=await T.save(page); await L.shot(page,P+'X-004','01-draft-saved');
  await T.toListing(B); await B.reload({waitUntil:'domcontentloaded'}).catch(()=>{}); 
  log('B url after reload '+B.url().slice(-20));
}
