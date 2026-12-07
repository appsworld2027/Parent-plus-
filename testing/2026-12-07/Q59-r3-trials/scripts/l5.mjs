export default async function({S,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); const page=S.coach.page,B=S.coachB.page; const P='provider-listing-publish-';
  const body=async(p)=>(await p.locator('body').innerText());
  await T.toListing(page); await T.setAll(page); let r=await T.save(page); log('save valid errs='+r.errs.length);
  // second device sees the draft
  await B.reload({waitUntil:'domcontentloaded'}); await T.toListing(B); await B.waitForTimeout(2500); const bv=await T.vals(B); log('B sees title='+bv['Listing title']+' status='+((await body(B)).match(/\n(Draft|Published)\n/)||[])[1]); await L.shot(B,P+'X-004','02-second-device-draft'); await L.shot(B,P+'X-042','01-second-device');
  // publish
  await page.getByRole('button',{name:'Publish',exact:true}).click(); await T.idle(page); await page.waitForTimeout(800); let t=await body(page); log('after publish: '+(t.match(/\n(Draft|Published)\n/)||[])[1]+' | '+(t.match(/Published on [^\n]*/)||['no date'])[0]+' | '+(t.match(/Not publicly visible[^\n]*/)||['no note'])[0]);
  await page.getByText(/Published on/).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,P+'X-006','01-published'); await L.shot(page,P+'X-014','01-published-private-note');
  // reload + sign-out/in equivalent: reload page and second device
  await page.reload({waitUntil:'domcontentloaded'}); await T.toListing(page); await page.waitForTimeout(2000); log('after reload status='+((await body(page)).match(/\n(Draft|Published)\n/)||[])[1]);
  await B.reload({waitUntil:'domcontentloaded'}); await T.toListing(B); await B.waitForTimeout(2500); log('B status after publish='+((await body(B)).match(/\n(Draft|Published)\n/)||[])[1]); await L.shot(B,P+'X-042','02-second-device-published');
  // edit while published
  await page.getByLabel('Price note',{exact:true}).fill('q59 Fictional price edited'); r=await T.save(page); await page.reload({waitUntil:'domcontentloaded'}); await T.toListing(page); await page.waitForTimeout(2000);
  t=await body(page); log('edit published: errs='+r.errs.length+' price='+await page.getByLabel('Price note',{exact:true}).inputValue()+' status='+(t.match(/\n(Draft|Published)\n/)||[])[1]); await L.shot(page,P+'X-009','01-edit-saved-still-published');
  // unpublish
  await page.getByRole('button',{name:'Unpublish',exact:true}).click(); await T.idle(page); await page.waitForTimeout(800); t=await body(page); const v=await T.vals(page); log('after unpublish: '+(t.match(/\n(Draft|Published)\n/)||[])[1]+' title kept='+v['Listing title']+' | has Publish btn='+await page.getByRole('button',{name:'Publish',exact:true}).count()); await L.shot(page,P+'X-010','01-unpublished-draft-kept');
}
