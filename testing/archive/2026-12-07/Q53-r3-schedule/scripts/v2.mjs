export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const E=page.getByLabel('Rental end date',{exact:true});
 for(const [d,id] of [['2027-01-21','45'],['2027-01-22','46'],['2027-01-20','44']]){
   await E.fill(d); await page.getByRole('button',{name:'Save rental end'}).click(); await page.waitForTimeout(2500);
   const t=await L.text(page,9000); log(`end ${d}: within45=${/Ends within 45 days/.test(t)} :: `+t.split('\n').filter(l=>/rental|Ends|saved|end date/i.test(l)).slice(0,5).join(' | '));
   await E.scrollIntoViewIfNeeded(); await H.shots(page,['venue-reschedule-history-CP6.2-B'],'0-'+id);
 }
 await page.getByLabel('Venue',{exact:true}).scrollIntoViewIfNeeded(); await H.shots(page,['venue-reschedule-history-CP6.2-H'],'01-venue-private-note');
 log((await L.text(page,9000)).split('\n').filter(l=>/Venue|Private|society|allow/i.test(l)).join(' | '));
}
