export default async function({page,ctx,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const al=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,200);
  const click=async(l)=>{ await page.getByRole('button',{name:l,exact:true}).click(); await page.waitForTimeout(3500); };
  const offers=async()=>(await T.btns(page)).filter(b=>/^Offer seat/.test(b)).join(' ; ');
  log('offer buttons now: '+await offers());
  const wa=page.getByRole('button',{name:"Tell q59 Flow B's family their waitlist place",exact:true});
  if(await wa.count()){ const [pop]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null),wa.click()]); log('waitlist WA url: '+(pop?decodeURIComponent(pop.url()).replace(/\+/g,' ').slice(0,330):'none')); if(pop) await pop.close().catch(()=>{}); }
  await click('Offer seat to q59 Flow B'); log('after offer: '+await al()+' | offers: '+await offers()+' | text: '+(await T.card(page)).split('\n').filter(l=>/Seat offered|Send seat offer/.test(l)).join(' / ')); await page.getByText('Seat offered',{exact:false}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-requests-CP5.4-H','01-seat-offered'); await L.shot(page,'trial-requests-CP5.4-N','01-one-offer-no-second-button');
  const w=page.getByRole('button',{name:"Send seat offer message to q59 Flow B on WhatsApp",exact:true}); if(await w.count()){ const [pop]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null),w.click()]); log('seat offer WA: '+(pop?decodeURIComponent(pop.url()).replace(/\+/g,' ').slice(0,300):'none')); if(pop) await pop.close().catch(()=>{}); }
  await click('Family said no for q59 Flow B'); log('after family no: '+await al()+' | B row: '+(await T.card(page)).split('\n').filter(l=>l.startsWith('q59 Flow B · ')).join('/')+' | offers now: '+await offers()); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-requests-CP5.4-B','01-declined-next-oldest-offered');
  // cancel
  await click('Cancel request for q59 Flow C'); log('cancel C: '+await al()+' | '+(await T.card(page)).split('\n').filter(l=>l.startsWith('q59 Flow C · ')).join('/'));
}
