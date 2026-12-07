export default async function({S,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); const A=S.coach.page,B=S.coachB.page; await T.toBatch(A); await T.toBatch(B);
  const r=await T.tryAdd(A,{name:'q59 Race',phone:'9000059030',note:'two devices'}); log('add',r.saved);
  await A.getByLabel('Proposed day and time for q59 Race',{exact:true}).fill('Sunday 10 am'); await A.getByRole('button',{name:'Propose a time for q59 Race',exact:true}).click(); await A.waitForTimeout(2500);
  // B reloads list
  await B.getByRole('button',{name:'Back to batches',exact:true}).click(); await B.waitForTimeout(1000); await B.getByRole('button',{name:'Open batch '+T.BATCH,exact:true}).click(); await B.waitForTimeout(4000);
  const rowB=async()=> (await T.card(B)).split('\n').filter(l=>l.includes('q59 Race')&&/ · /.test(l)).join('/');
  log('B sees: '+await rowB());
  await A.getByRole('button',{name:'Decline q59 Race',exact:true}).click(); await A.waitForTimeout(2500);
  log('A after decline: '+(await T.card(A)).split('\n').filter(l=>l.includes('q59 Race')&&/ · /.test(l)).join('/'));
  await B.getByRole('button',{name:'Accept q59 Race',exact:true}).click(); await B.waitForTimeout(3000);
  const al=(await B.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a));
  log('B accept after A declined: alerts='+JSON.stringify(al)+' row now: '+await rowB()); await B.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(B,'trial-requests-X-041','01-second-device-refused'); await L.shot(B,'coach-plus-trial-waitlist-X-015','01-second-device-refused');
  // two-tab add of same name
  await Promise.all([T.tryAdd(A,{name:'q59 Twin',phone:'',note:'A'}),T.tryAdd(B,{name:'q59 Twin',phone:'',note:'B'})]);
  await A.waitForTimeout(2500); await A.getByRole('button',{name:'Back to batches',exact:true}).click(); await A.waitForTimeout(800); await A.getByRole('button',{name:'Open batch '+T.BATCH,exact:true}).click(); await A.waitForTimeout(4000);
  log('twin rows after both saved: '+(await T.card(A)).split('\n').filter(l=>l.startsWith('q59 Twin · ')).length);
  // session ended: 401 on decide RPC
  await A.route('**/rest/v1/rpc/**',r=>/decide_trial|trial/.test(r.request().url())?r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}):r.continue());
  await T.tryAdd(A,{name:'q59 Expired',phone:'',note:''}).then(x=>log('401 on add: saved='+x.saved+' '+JSON.stringify(x.alerts))); await A.unroute('**/rest/v1/rpc/**');
  await A.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(A,'trial-requests-X-022','01-session-ended-add'); await L.shot(A,'coach-plus-trial-waitlist-X-018','01-session-ended');
}
