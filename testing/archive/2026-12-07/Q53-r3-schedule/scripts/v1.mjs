export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const msgs=async()=> (await L.text(page,9000)).split('\n').filter(l=>/venue|rent|saved|too long|at most|characters|could not|Nothing/i.test(l)).slice(0,8).join(' | ');
 const V=page.getByLabel('Venue',{exact:true}), R=page.getByLabel('Rent or booking note',{exact:true});
 for(const [n,rn,id] of [[201,0,'SC-002-a'],[200,300,'SC-002-b'],[0,301,'SC-002-c']]){
   await V.fill(n?'V'.repeat(n):'Community hall (fictional)'); await R.fill(rn?'r'.repeat(rn):''); await V.scrollIntoViewIfNeeded();
   await page.getByRole('button',{name:'Save venue note'}).click(); await page.waitForTimeout(3000);
   log(`venue ${n} rent ${rn}: ${await msgs()}`); await H.shots(page,['venue-reschedule-history-SC-002'],'0-'+id);
 }
 log(ev.filter(e=>/save_batch_venue|venue/.test(e)).map(e=>e.slice(0,170)).join('\n'));
}
