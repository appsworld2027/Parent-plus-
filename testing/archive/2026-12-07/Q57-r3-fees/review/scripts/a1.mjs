export default async function({browser,ctx,page,L,log,pw}){
  const {ctx:c,page:p}=await (async()=>{const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Los_Angeles',locale:'en-IN'}); return {ctx:c,page:await c.newPage()};})();
  await L.shiftClock(p,'2027-01-15T18:29:00Z');
  await L.signIn(p,pw,'coach'); log('signed in LA, clock 15 Jan 23:59 IST');
  const go=async(lab)=>{
    await p.getByRole('tab',{name:'Fees',exact:true}).click({force:true}); await p.waitForTimeout(3000);
    await p.getByRole('button',{name:'Dec',exact:true}).click().catch(()=>{}); await p.waitForTimeout(2500); const bf=p.getByRole('button',{name:'Back to fees',exact:true}); if(await bf.count()) await bf.first().click().catch(()=>{});
    await p.getByRole('button',{name:/Open invoice for Nia/}).first().click({timeout:15000}).catch(e=>log('no open invoice'));
    await p.waitForTimeout(2500);
    await p.getByRole('button',{name:'Record manual payment',exact:true}).click({timeout:15000}).catch(e=>log('no record btn'));
    await p.waitForTimeout(1500);
    log(lab+' received date default: '+await p.getByLabel(/Received date/).inputValue().catch(()=>'?')+' | '+(await L.lines(p,/Today|2027|2026/,800)).slice(0,3).join(' / '));
    await L.shot(p,'core-fees-X-029','R02-'+lab);
  };
  await go('a-2359ist');
  await p.clock.setFixedTime(new Date('2027-01-15T18:31:00Z')); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(6000);
  await go('b-0001ist');
  await c.close();
}
