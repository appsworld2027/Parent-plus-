export default async function({S,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); const page=S.coach.page,B=S.coachB.page; const P='provider-listing-publish-';
  const body=async(p)=>(await p.locator('body').innerText()); const st=async(p)=>((await body(p)).match(/\n(Draft|Published)\n/)||[])[1];
  await T.toListing(page); if(await page.getByRole('button',{name:'Unpublish',exact:true}).count()){ await page.getByRole('button',{name:'Unpublish',exact:true}).click(); await T.idle(page); } await T.setAll(page); await T.save(page);
  // double tap Publish -> count rpc calls
  const calls=[]; page.on('request',r=>{ if(/rpc\/(publish|save|unpublish)_provider_listing/.test(r.url())&&r.method()==='POST') calls.push(r.url().split('/rpc/')[1]); });
  await page.getByRole('button',{name:'Publish',exact:true}).dblclick(); await T.idle(page); log('double tap publish: calls='+calls.join(',')+' status='+await st(page)); await L.shot(page,P+'X-044','01-double-tap-publish');
  // offline save
  await page.getByLabel('Price note',{exact:true}).fill('q59 offline edit'); await page.route('**/rest/v1/rpc/save_provider_listing*',r=>r.abort('failed'));
  await T.saveBtn(page).click(); await T.idle(page); await page.waitForTimeout(1500); let t=await body(page); log('offline save: toast='+(t.match(/not saved[^\n]*|Try again[^\n]*/)||['none'])[0]+' input kept='+await page.getByLabel('Price note',{exact:true}).inputValue()); await L.shot(page,P+'X-046','01-offline-save');
  await page.unroute('**/rest/v1/rpc/save_provider_listing*');
  await T.saveBtn(page).click(); await T.idle(page); log('retry ok, status='+await st(page));
  // lost response
  await page.getByLabel('Price note',{exact:true}).fill('q59 lost reply edit'); await page.route('**/rest/v1/rpc/save_provider_listing*',async r=>{ await r.fetch(); await r.abort('failed'); });
  await T.saveBtn(page).click(); await T.idle(page); await page.waitForTimeout(1500); await page.unroute('**/rest/v1/rpc/save_provider_listing*');
  const rr=await T.reload(page); if(rr!==0) log('reload needed Retry x'+rr); await T.toListing(page); await page.waitForTimeout(2000); log('lost reply: server value after reload='+await page.getByLabel('Price note',{exact:true}).inputValue()+' status='+await st(page)); await L.shot(page,P+'X-047','01-lost-reply-reload');
  await T.saveBtn(page).click(); await T.idle(page); log('retry after lost: ok status='+await st(page));
  // 401 session ended
  await page.getByLabel('Price note',{exact:true}).fill('q59 expired session'); await page.route('**/rest/v1/rpc/save_provider_listing*',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
  await T.saveBtn(page).click(); await T.idle(page); await page.waitForTimeout(1500); t=await body(page); log('401: toast='+(t.match(/not saved[^\n]*|sign in[^\n]*|Sign in[^\n]*/)||['none'])[0]+' url='+page.url().slice(-12)); await L.shot(page,P+'X-048','01-session-ended-save'); await page.unroute('**/rest/v1/rpc/save_provider_listing*');
  // load failure
  await page.route('**/rest/v1/rpc/get_my_provider_listing*',r=>r.abort('failed')); await T.reload(page);
  await page.getByRole('button',{name:/^Menu/}).first().click({timeout:60000}).catch(()=>{}); await page.waitForTimeout(800); await page.getByText('Listing',{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(6000); t=await body(page);
  log('load fail: '+(t.match(/Provider listing[^\n]*\n[^\n]*/)||['none'])[0].replace(/\n/g,' | ')+' hasForm='+await page.getByLabel('Listing title',{exact:true}).count()); await L.shot(page,P+'X-049','01-load-fail'); await page.unroute('**/rest/v1/rpc/get_my_provider_listing*');
  // loading state (slow)
  await page.route('**/rest/v1/rpc/get_my_provider_listing*',async r=>{ await new Promise(s=>setTimeout(s,6000)); r.continue(); });
  await T.reload(page); await page.getByRole('button',{name:/^Menu/}).first().click({timeout:60000}); await page.waitForTimeout(800); await page.getByText('Listing',{exact:true}).first().click(); await page.waitForTimeout(1500); log('loading state: '+(await body(page)).match(/Loading your listing[^\n]*/)); await L.shot(page,P+'X-050','01-loading'); await page.unroute('**/rest/v1/rpc/get_my_provider_listing*'); await T.toListing(page);
}
