export default async function({S,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); const LL=await import('./ll.mjs?v='+Date.now()); const page=S.coach.page;
  const cnt=[]; page.on('request',r=>{ if(/rpc\/decide_trial_request/.test(r.url())&&r.method()==='POST') cnt.push(1); });
  await T.toBatch(page); const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,200);
  const row=async(n)=>(await T.card(page)).split('\n').filter(l=>l.startsWith(n+' · ')).join('/');
  for(const n of ['q59 Dbl A','q59 Dbl B']) await T.tryAdd(page,{name:n,phone:'9000059070'});
  // decide double tap
  await page.getByRole('button',{name:'Waitlist q59 Dbl A',exact:true}).dblclick(); await page.waitForTimeout(4000); log('double tap Waitlist: decide calls='+cnt.length+' row='+await row('q59 Dbl A')); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'coach-plus-trial-waitlist-X-014','01-double-tap-waitlist');
  // decide offline
  await page.route('**/rest/v1/rpc/decide_trial_request*',r=>r.abort('failed')); await page.getByRole('button',{name:'Decline q59 Dbl B',exact:true}).click(); await page.waitForTimeout(3000);
  log('offline decline: '+await al()+' row='+await row('q59 Dbl B')); await L.shot(page,'coach-plus-trial-waitlist-X-016','02-offline-decline'); await page.unroute('**/rest/v1/rpc/decide_trial_request*');
  await page.getByRole('button',{name:'Decline q59 Dbl B',exact:true}).click(); await page.waitForTimeout(4000); log('retry decline row='+await row('q59 Dbl B'));
  // keyboard accept/waitlist
  await T.tryAdd(page,{name:'q59 Kbd Two',phone:''}); await page.getByRole('button',{name:'Waitlist q59 Kbd Two',exact:true}).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(4000); log('keyboard waitlist: '+await row('q59 Kbd Two')); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'coach-plus-trial-waitlist-X-026','02-keyboard-waitlist');
  // blank name
  let r=await T.tryAdd(page,{name:'   ',phone:''}); log('blank name: saved='+r.saved+' '+JSON.stringify(r.alerts)); await L.shot(page,'trial-requests-SC-002','01-blank-name-refused'); await T.cancelForm(page);
  // loading state
  await page.route('**/rest/v1/trial_requests*',async r=>{ await new Promise(s=>setTimeout(s,5000)); await r.continue().catch(()=>{}); });
  await page.getByRole('button',{name:'Back to batches',exact:true}).click(); await page.waitForTimeout(500); await page.getByRole('button',{name:'Open batch '+T.BATCH,exact:true}).click(); await page.waitForTimeout(1500);
  const t=await page.locator('body').innerText(); log('loading text: '+/Trial requests\nLoading/.test(t)); await page.getByText('Loading…',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'coach-plus-trial-waitlist-X-020','01-loading'); await L.shot(page,'trial-requests-X-024','01-loading'); await page.waitForTimeout(7000); await page.unroute('**/rest/v1/trial_requests*');
  // 7-digit phone whatsapp reason
  await T.toBatch(page); await T.tryAdd(page,{name:'q59 Short Phone',phone:'+1000000'}); await page.getByRole('button',{name:'Decline q59 Short Phone',exact:true}).click(); await page.waitForTimeout(4000);
  log('short-phone closed row text: '+(await T.card(page)).split('\n').filter(l=>/WhatsApp needs|No phone/.test(l)).slice(-2).join(' / ')); 
  // listing: coach2 view
  const p2=S.coach2.page; await LL.reload(p2); await p2.getByRole('button',{name:/^Menu/}).first().click(); await p2.waitForTimeout(600); await p2.getByText('Listing',{exact:true}).first().click(); await p2.waitForTimeout(3500); await L.shot(p2,'provider-listing-publish-X-007','01-other-coach-no-access'); await L.shot(p2,'provider-listing-publish-X-012','01-other-coach-get-verified-first'); log('coach2 listing: '+(await L.text(p2,600)).replace(/\n+/g,' | ').slice(80,330));
}
