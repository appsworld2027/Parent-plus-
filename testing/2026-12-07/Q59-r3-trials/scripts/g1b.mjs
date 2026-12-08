export default async function({page,ctx,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const rowOf=async(n)=>{ const t=await T.card(page); return t.split('\n').filter(l=>l.includes(n)&&/ · /.test(l)).join(' / '); };
  const click=async(lbl)=>{ await page.getByRole('button',{name:lbl,exact:true}).click(); await page.waitForTimeout(2500); };
  const alerts=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,300);
  const sc=async(id,s)=>L.shot(page,id,s);
  for(const [n,p] of [['q59 Flow A','9000059010'],['q59 Flow B','+91 90000 59011'],['q59 Flow C',''],['q59 Flow D','+1000000']]) { const r=await T.tryAdd(page,{name:n,phone:p,note:'q59 note'}); log('add',n,r.saved); }
  log('A before: '+await rowOf('q59 Flow A'));
  log('Accept btn for A present before proposal: '+await page.getByRole('button',{name:'Accept q59 Flow A',exact:true}).count());
  await sc('flow','01-new-requests');
  // propose time
  await page.getByLabel('Proposed day and time for q59 Flow A',{exact:true}).fill('Saturday 4 pm'); await click('Propose a time for q59 Flow A');
  log('A after propose: '+await rowOf('q59 Flow A')+' | '+await alerts()); log('A text: '+(await T.card(page)).split('\n').filter(l=>/Proposed:|Not booked|WhatsApp/.test(l)).slice(0,5).join(' / '));
  await sc('flow','02-proposed');
  // whatsapp popup
  const wa=page.getByRole('button',{name:'Send proposed time to q59 Flow A on WhatsApp',exact:true});
  if(await wa.count()){ const [pop]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null), wa.click()]); log('WA popup url: '+(pop?decodeURIComponent(pop.url()).slice(0,400):'none')); if(pop) await pop.close().catch(()=>{}); } else log('no WA button for proposal');
  // accept A
  await click('Accept q59 Flow A'); log('A after accept: '+await rowOf('q59 Flow A')+' | '+await alerts()); await sc('flow','03-accepted');
  log('A done-row text: '+(await T.card(page)).split('\n').filter(l=>/seat is held|Held|hold|expires|WhatsApp|Reply/.test(l)).slice(0,8).join(' / '));
  // waitlist B, C
  await click('Waitlist q59 Flow B'); log('B: '+await rowOf('q59 Flow B')+' | '+await alerts());
  await click('Waitlist q59 Flow C'); log('C: '+await rowOf('q59 Flow C')+' | '+await alerts()); await sc('flow','04-waitlisted');
  log('waitlist helper lines: '+(await T.card(page)).split('\n').filter(l=>/Offer seat|oldest|Tell /.test(l)).join(' / '));
  // decline D with family message
  await page.getByLabel('Message to the family (optional)',{exact:true}).fill('q59 sorry, batch is full'); await click('Decline q59 Flow D');
  log('D: '+await rowOf('q59 Flow D')+' | '+await alerts()); log('D done-row: '+(await T.card(page)).split('\n').filter(l=>/WhatsApp|reply|No phone|country code/.test(l)).slice(0,6).join(' / ')); await sc('flow','05-declined');
  log('btns for closed D: '+(await T.btns(page)).filter(b=>/q59 Flow D/.test(b)).join(' ; '));
  log('FINAL '+(await T.card(page)).split('\n').filter(l=>/ · (New|Proposed|Accepted|Waitlisted|Declined)/.test(l)&&/q59 Flow/.test(l)).join(' / '));
}
