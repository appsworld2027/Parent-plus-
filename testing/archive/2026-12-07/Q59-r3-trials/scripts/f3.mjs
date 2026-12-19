export default async function({S,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); const page=S.coach.page; await T.toBatch(page);
  const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,200);
  const row=async(n)=>(await T.card(page)).split('\n').filter(l=>l.startsWith(n+' · ')).join('/');
  const prop=async(n,v)=>{ await page.getByLabel('Proposed day and time for '+n,{exact:true}).fill(v); await page.getByRole('button',{name:'Propose a time for '+n,exact:true}).click(); await page.waitForTimeout(3200); };
  // proposal limits and probes on one request
  await T.tryAdd(page,{name:'q59 Prop Lim',phone:'9000059080'}); const lim=async(v)=>{ await page.getByLabel('Proposed day and time for q59 Prop Lim',{exact:true}).fill(v); const kept=(await page.getByLabel('Proposed day and time for q59 Prop Lim',{exact:true}).inputValue()).length; await page.getByRole('button',{name:'Propose a time for q59 Prop Lim',exact:true}).click(); await page.waitForTimeout(3200); return kept+' '+await al(); };
  log('propose blank: '+await lim('')); log('propose 1 char: '+await lim('x')); log('propose 120: '+(await lim('a'.repeat(120))).slice(0,90)); log('propose 121: '+(await lim('b'.repeat(121))).slice(0,90)); await L.shot(page,'trial-enrolment-Q7-001','02-proposal-121-truncated');
  for(const p of ['<script>alert(1)</script>',"' OR 1=1 --"]){ log('propose probe: '+(await lim(p)).slice(0,90)); }
  log('5000 chars: '+(await lim('z'.repeat(5000))).slice(0,90)); await L.shot(page,'trial-guards-Q7-003','01-probe-proposal');
  // network off during propose
  await page.route('**/rest/v1/rpc/propose_trial_time*',r=>r.abort('failed')); await page.route('**/rest/v1/rpc/*propos*',r=>r.abort('failed')); await page.getByLabel('Proposed day and time for q59 Prop Lim',{exact:true}).fill('Monday 6 pm'); await page.getByRole('button',{name:'Propose a time for q59 Prop Lim',exact:true}).click(); await page.waitForTimeout(3000); log('propose offline: '+await al()+' kept='+await page.getByLabel('Proposed day and time for q59 Prop Lim',{exact:true}).inputValue()); await L.shot(page,'trial-enrolment-Q7-005','01-propose-offline'); await page.unroute('**/rest/v1/rpc/propose_trial_time*'); await page.unroute('**/rest/v1/rpc/*propos*');
  // seat reply failure
  await T.tryAdd(page,{name:'q59 Reply Fail',phone:'9000059081'}); await prop('q59 Reply Fail','Friday 5 pm'); await page.getByRole('button',{name:'Accept q59 Reply Fail',exact:true}).click(); await page.waitForTimeout(3500);
  await page.route('**/rest/v1/rpc/log_seat_reply*',r=>r.abort('failed')); await page.route('**/rest/v1/rpc/*reply*',r=>r.abort('failed')); await page.getByRole('button',{name:'Family said yes for q59 Reply Fail',exact:true}).click(); await page.waitForTimeout(3000);
  log('reply save fails: '+await al()+' | enrol btn='+await page.getByRole('button',{name:'Enrol q59 Reply Fail',exact:true}).count()); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-guards-SC-017','01-reply-save-fails'); await page.unroute('**/rest/v1/rpc/log_seat_reply*'); await page.unroute('**/rest/v1/rpc/*reply*');
  // eight accepted
  for(let i=0;i<8;i++){ const n='q59 Acc '+i; await T.tryAdd(page,{name:n,phone:'90000591'+(10+i)}); await prop(n,'Day '+i+' 4 pm'); await page.getByRole('button',{name:'Accept '+n,exact:true}).click(); await page.waitForTimeout(3000); }
  const c=await T.card(page); log('accepted rows listed: '+[0,1,2,3,4,5,6,7].map(i=>new RegExp('q59 Acc '+i+' · Accepted').test(c)?'Y':'N').join('')); await L.shot(page,'trial-guards-SC-012','01-eight-accepted');
}
