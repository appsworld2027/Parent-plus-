export default async function({page,L,log,ctx}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500);
  const reqs=[]; page.on('request',r=>{ if(/post_batch_announcement/.test(r.url())) reqs.push(r.method()); });
  const msg='Bring an apron on Saturday. Q48 test notice.';
  const area=page.getByLabel('Announcement message'); await area.scrollIntoViewIfNeeded();
  const note=async()=>{ const t=await L.text(page,6000); const i=t.indexOf('Announce to a batch'); return t.slice(i,i+600).replace(/\n/g,' | '); };
  await area.fill(msg); await page.getByRole('button',{name:'Post announcement'}).click(); await page.waitForTimeout(4000);
  log('POST1: '+await note()); log('calls='+reqs.length);
  await area.fill(msg); await page.getByRole('button',{name:'Post announcement'}).click(); await page.waitForTimeout(4000);
  log('POST2 same text: '+await note()); log('calls='+reqs.length);
  log('SHOT '+await L.shot(page,'QA-DEF-1906','same-text-again'));
  const before=reqs.length;
  await area.fill('A different offline notice Q48.'); await ctx.setOffline(true); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Post announcement'}).click(); await page.waitForTimeout(2500);
  log('OFFLINE: '+await note()); log('calls added offline='+(reqs.length-before));
  log('SHOT '+await L.shot(page,'QA-DEF-2603','offline'));
  await ctx.setOffline(false);
}
