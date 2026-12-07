export default async function({page,L,log}){
  const T=await import('./pl.mjs?v='+Date.now()); const LL=await import('./ll.mjs?v='+Date.now()); await T.toProfile(page); const P='provider-profile-verification-';
  const body=async()=>page.locator('body').innerText(); const idle=async()=>{ await page.waitForTimeout(600); for(let i=0;i<40;i++){ if(!await page.locator('[role=button][aria-disabled=true]').count()) break; await page.waitForTimeout(500);} await page.waitForTimeout(500); };
  await T.setAll(page,{'Years of experience':'7'}); let r=await T.save(page); const rr=await LL.reload(page); if(rr) log('reload retry '+rr); await T.toProfile(page); await page.waitForTimeout(1500);
  const v=await T.vals(page); log('persist after reload: exp='+v['Years of experience']+' name='+v['Full name']+' status='+await T.status(page)); await L.shot(page,P+'X-003','01-persists-after-reload');
  // offline save
  await page.getByLabel('Years of experience',{exact:true}).fill('8'); await page.route('**/rest/v1/rpc/save_provider_profile*',r=>r.abort('failed')); await page.route('**/rest/v1/rpc/*provider*profile*',r=>/save/.test(r.request().url())?r.abort('failed'):r.fallback());
  await page.getByRole('button',{name:'Save profile',exact:true}).click(); await idle(); let t=await body(); log('offline save: '+(t.match(/not saved[^\n]*|Try again[^\n]*/i)||['none'])[0]+' kept='+await page.getByLabel('Years of experience',{exact:true}).inputValue()); await L.shot(page,P+'X-037','01-offline-save'); await page.unroute('**/rest/v1/rpc/save_provider_profile*'); await page.unroute('**/rest/v1/rpc/*provider*profile*');
  // lost response
  const h=async r=>{ if(/save_provider/.test(r.request().url())){ await r.fetch(); await r.abort('failed'); } else r.fallback(); }; await page.route('**/rest/v1/rpc/**',h);
  await page.getByRole('button',{name:'Save profile',exact:true}).click(); await idle(); await page.unroute('**/rest/v1/rpc/**',h); const rr2=await LL.reload(page); await T.toProfile(page); await page.waitForTimeout(1500); log('lost reply: server exp after reload='+await page.getByLabel('Years of experience',{exact:true}).inputValue()); await L.shot(page,P+'X-038','01-lost-reply-reload');
  // 401 on save
  await page.getByLabel('Years of experience',{exact:true}).fill('9'); const h2=r=>/save_provider/.test(r.request().url())?r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}):r.fallback(); await page.route('**/rest/v1/rpc/**',h2);
  await page.getByRole('button',{name:'Save profile',exact:true}).click(); await idle(); t=await body(); log('401 save: '+(t.match(/not saved[^\n]*|sign in[^\n]*/i)||['none'])[0]); await L.shot(page,P+'X-039','01-session-ended'); await page.unroute('**/rest/v1/rpc/**',h2);
  // load failure
  const h3=r=>/get_my_provider|provider_profile|get_provider/.test(r.request().url())?r.abort('failed'):r.fallback(); await page.route('**/rest/v1/rpc/**',h3); await LL.reload(page); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(600); await page.getByText('Profile and verification',{exact:true}).first().click(); await page.waitForTimeout(6000); t=await body(); log('load fail: '+t.slice(t.indexOf('Provider profile'),t.indexOf('Provider profile')+200).replace(/\n+/g,' | ')+' | fields='+await page.getByLabel('Full name',{exact:true}).count()); await L.shot(page,P+'X-040','01-load-fail'); await page.unroute('**/rest/v1/rpc/**',h3);
  await T.toProfile(page).catch(()=>{});
}
