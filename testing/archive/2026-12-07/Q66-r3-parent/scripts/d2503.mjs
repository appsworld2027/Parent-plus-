// QA-DEF-2503: MODE=approve approves Ria Test's card; MODE=check (fresh browser, signed in again) reads its state.
export default async function({page,L,log,q}){
  const ID='QA-DEF-2503', MODE=q.get('mode')||'approve'; const ev=[]; L.trace(page,ev,/child_card/);
  await L.menu(page,'Child cards'); await page.waitForTimeout(2000);
  log('list: '+(await L.text(page,2500)).split('\n').slice(5,30).join(' | '));
  await page.getByText(/Ria Test/).first().click(); await page.waitForTimeout(4000);
  await L.shot(page,ID,MODE==='approve'?'01-card-before':'03-card-after-new-sign-in');
  const t=await L.text(page,5000); log('card ('+MODE+'): approveBtn='+(await page.getByRole('button',{name:'Approve card'}).count())+' approvedLine='+/Approved\. Send it to this family/.test(t)+' withdrawn='+/records changed after you approved/.test(t));
  if(MODE==='approve'){
    await page.getByRole('button',{name:'Approve card'}).click(); await page.waitForTimeout(4000);
    await L.shot(page,ID,'02-approved');
    const t2=await L.text(page,5000); log('after approve: approvedLine='+/Approved\. Send it to this family/.test(t2)+' approveBtn='+(await page.getByRole('button',{name:'Approve card'}).count()));
  }
  log('RPC/REST: '+ev.map(e=>e.slice(0,220)).join('\n'));
}
