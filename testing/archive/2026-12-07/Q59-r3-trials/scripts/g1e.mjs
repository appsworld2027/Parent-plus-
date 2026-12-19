export default async function({S,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); const A=S.coach.page,B=S.coachB.page;
  const reopen=async(p)=>{ await p.getByRole('button',{name:'Back to batches',exact:true}).click(); await p.waitForTimeout(800); await p.getByRole('button',{name:'Open batch '+T.BATCH,exact:true}).click(); await p.waitForTimeout(4500); };
  const row=async(p,n)=>(await T.card(p)).split('\n').filter(l=>l.startsWith(n+' · ')).join('/');
  await T.tryAdd(A,{name:'q59 Race2',phone:'9000059031'}); await A.getByLabel('Proposed day and time for q59 Race2',{exact:true}).fill('Sunday 11 am'); await A.getByRole('button',{name:'Propose a time for q59 Race2',exact:true}).click(); await A.waitForSelector('text=Proposed: Sunday 11 am'); 
  await reopen(B); log('B sees '+await row(B,'q59 Race2'));
  await A.getByRole('button',{name:'Decline q59 Race2',exact:true}).click(); await A.waitForFunction(()=>/q59 Race2 · Declined/.test(document.body.innerText),null,{timeout:20000}); log('A: '+await row(A,'q59 Race2'));
  await B.getByRole('button',{name:'Accept q59 Race2',exact:true}).click(); await B.waitForTimeout(6000);
  const al=(await B.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a));
  log('B accept after A declined: alerts='+JSON.stringify(al)+' | row on B: '+await row(B,'q59 Race2'));
  await B.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(B,'trial-requests-X-041','01-second-device-refused'); await L.shot(B,'coach-plus-trial-waitlist-X-015','01-second-device-refused');
  await reopen(B); log('B after reload: '+await row(B,'q59 Race2')+' accepted-count='+((await T.card(B)).match(/q59 Race2 · Accepted/g)||[]).length);
}
