export default async function({coach:page,L,log,q}){
  const open=async()=>{ await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500); };
  for(const [ep,mode] of [['observations','500'],['attendance','500'],['class_sessions','abort'],['observations','timeout']]){
    await open(); const pat=`**/rest/v1/${ep}?**`; 
    await page.route(pat,async r=>{ if(mode==='500') r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}); else if(mode==='abort') r.abort('failed'); else { await new Promise(x=>setTimeout(x,25000)); r.abort('timedout'); } });
    const t0=Date.now(); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(mode==='timeout'?12000:4500);
    const t=await L.text(page,14000); const a=t.indexOf('Child card: monthly'); const seg=t.slice(a,t.indexOf('Archive Ria')).replace(/\n+/g,' / ');
    log(`${ep} ${mode} (+${((Date.now()-t0)/1000).toFixed(0)}s): `+seg.slice(300,700)+' | allDone='+/all done|Nothing was recorded/i.test(seg)); await L.shot(page,'coach-plus-child-card-X-009',`${ep}-${mode}`); await page.unroute(pat);
  }
}
