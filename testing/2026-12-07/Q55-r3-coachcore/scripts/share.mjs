const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'coach'); const who=q.get('who')||'ria';
  await tab(page,'Post'); await page.waitForTimeout(5000);
  const b=page.getByRole('button',{name:'Open recorded observation'}); const n=await b.count();
  for(let i=0;i<n;i++){ await b.nth(i).click(); await page.waitForTimeout(3000); const t=await L.text(page,1500); if(t.includes(who==='ria'?'Ria Test':'Kiara Test')&&t.includes('Selected students: 1')) break; await tab(page,'Post'); await page.waitForTimeout(4000); }
  await page.getByRole('button',{name:'Review and share to Parent'}).click(); await page.getByText('Who should receive this?').waitFor({timeout:30000}); await page.waitForTimeout(2500);
  const ph=page.getByRole('checkbox',{name:/Include class photo/}); log('photo boxes: '+await ph.count()+' disabled: '+JSON.stringify(await ph.evaluateAll(es=>es.map(e=>e.getAttribute('aria-disabled')||e.disabled))));
  if(who==='ria'){ await ph.first().click(); await page.waitForTimeout(500); log('ticked photo1 checked='+await ph.first().getAttribute('aria-checked')); }
  await page.getByText('Who should receive this?').scrollIntoViewIfNeeded(); await L.shot(page,'share-'+who,'01-review');
  // cancel leg: no reviewed tick -> try share
  const sb=page.getByRole('button',{name:'Share approved feedback to Parent'}); log('share disabled before review tick='+await sb.isDisabled());
  await L.shot(page,'core-feedback-observations-X-020','01-cancel-nothing-sent-'+who);
  await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click();
  await sb.click(); await page.waitForTimeout(6000);
  log((await L.lines(page,/shared|Shared|held|Held|approved|sent|Cancelled|revision|handoff/i)).join('|').slice(0,900));
  await page.getByText(/Held feedback and review history/).scrollIntoViewIfNeeded(); await L.shot(page,'share-'+who,'02-after-share');
}
