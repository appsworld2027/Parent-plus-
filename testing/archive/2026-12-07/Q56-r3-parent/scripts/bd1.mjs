export default async function({parent:page,L,log}){
  const seg=async(re)=>{ const t=await L.text(page,16000); return (await L.lines(page,re,16000)).slice(0,3).join(' | '); };
  const rr=page.getByLabel('Reason for report'); await rr.scrollIntoViewIfNeeded(); log('submit buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/report|submit/i.test(b))));
  await rr.fill('z'.repeat(301)); const sb=page.getByRole('button',{name:/Submit report|Send report|Report$/i}).last(); await sb.click().catch(()=>log('no submit btn')); await page.waitForTimeout(2500); log('301: '+await seg(/300|too long|characters|Reason/i)); await L.shot(page,'parent-prd-trace-X-231','01-report-301');
  await rr.fill('y'.repeat(300)); await L.shot(page,'parent-prd-trace-X-231','02-report-300-filled');
  await rr.fill('');
  const box=page.getByLabel('Message',{exact:true});
  for(const [l,n] of [['1000',1000],['1001',1001],['blank',0]]){ await box.fill(n?'m'.repeat(n):'   '); await page.getByRole('button',{name:'Send message'}).first().click(); await page.waitForTimeout(3000); const e=await seg(/1000|too long|characters|empty|blank|Write a message|could not/i); log('msg '+l+': '+e); await box.scrollIntoViewIfNeeded(); await L.shot(page,'parent-prd-trace-X-204',`msg-${l}`); }
  const ci=await page.evaluate(()=>[...document.querySelectorAll('textarea')].map(e=>e.value.length)); log('textarea lengths '+ci);
}
