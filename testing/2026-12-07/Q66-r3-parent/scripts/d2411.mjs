// QA-DEF-2411: (a) the batch screen reads trial_requests only after sweep_trial_requests has answered (sweep held 2 s at the network
// layer to make the order visible); (b) a stale second tab deciding an already-decided request gets "That change is not allowed now."
export default async function({page,ctx,L,log,signIn}){
  const ID='QA-DEF-2411', kid='Mira Test';
  const openBatch=async(p)=>{ await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(2000); await p.getByRole('button',{name:'Batches',exact:true}).click(); await p.waitForTimeout(2000); await p.getByRole('button',{name:'Open batch Clay Twins'}).click(); await p.waitForTimeout(4500); };
  const ev=[]; const T=()=>new Date().toISOString().slice(11,23);
  await ctx.route('**/rest/v1/rpc/sweep_trial_requests', async r=>{ ev.push(T()+' sweep held'); await new Promise(z=>setTimeout(z,2000)); await r.continue(); });
  page.on('request',r=>{ if(/trial_requests\?/.test(r.url())) ev.push(T()+' GET trial_requests status='+(decodeURIComponent(r.url()).match(/status=in\.\(([^)]*)\)/)||[])[1]); if(/sweep_trial_requests/.test(r.url())) ev.push(T()+' REQ sweep'); });
  page.on('requestfinished',r=>{ if(/sweep_trial_requests/.test(r.url())) ev.push(T()+' DONE sweep'); });
  await openBatch(page);
  log('first open order:\n'+ev.join('\n'));
  if(!(await page.getByText(kid+' ·').count())){
    await page.getByRole('button',{name:'Add a trial request'}).click(); await page.waitForTimeout(800);
    await page.getByLabel('Trial child name').fill(kid); await page.getByLabel('Trial guardian phone').fill('+91 90000 00152');
    await page.getByRole('button',{name:'Save trial request'}).click(); await page.waitForTimeout(4000);
    await page.getByLabel('Proposed day and time for '+kid).fill('Saturday 4 pm');
    await page.getByRole('button',{name:'Propose a time for '+kid}).click(); await page.waitForTimeout(4000);
  }
  await L.shot(page,ID,'01-proposed'); log('tab1: '+(await L.lines(page,new RegExp(kid+'|Proposed|not allowed'),9000)).slice(0,6).join(' | '));
  const p2=await ctx.newPage(); await signIn(p2); await openBatch(p2);
  log('tab2 before: '+(await L.lines(p2,new RegExp(kid+'|Proposed'),9000)).slice(0,4).join(' | '));
  await page.getByRole('button',{name:'Decline '+kid}).click(); await page.waitForTimeout(4000);
  log('tab1 after decline: '+(await L.lines(page,new RegExp(kid+'|declined|not allowed'),9000)).slice(0,4).join(' | '));
  const resp=p2.waitForResponse(r=>/decide_trial_request/.test(r.url()),{timeout:15000}).then(async r=>r.status()+' '+(await r.text()).slice(0,160)).catch(()=>'no response');
  await p2.getByRole('button',{name:'Decline '+kid}).click(); log('tab2 server answer: '+await resp); await p2.waitForTimeout(2500);
  const t2=await L.text(p2,9000); log(`tab2 stale decline: notAllowed=${t2.includes('That change is not allowed now.')} alreadyDecided=${/Already decided/.test(t2)} lines=`+(await L.lines(p2,/not allowed|Already|could not|declined/i,9000)).slice(0,4).join(' | '));
  await L.shot(p2,ID,'02-stale-tab-refusal');
}
