const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  const ev=[]; page.on('response',async r=>{ if(/rest\/v1|storage/.test(r.url())&&r.status()>=400) ev.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,100)+' '+(await r.text().catch(()=>'')).slice(0,150)); });
  await tab(page,'Post'); await page.waitForTimeout(5000);
  const btns=page.getByRole('button',{name:'Open recorded observation'}); log('observations: '+await btns.count());
  await btns.first().click(); await page.waitForTimeout(4000);
  log((await L.lines(page,/Selected students|Ria|Kiara|Batch:/)).join('|'));
  const b=page.getByRole('button',{name:'Review and share to Parent'}); log('review btn disabled='+await b.isDisabled()+' aria-busy='+await b.getAttribute('aria-busy'));
  await b.click(); const t0=Date.now(); let ok=false; for(let i=0;i<20;i++){ await page.waitForTimeout(1500); if(await page.getByText('Who should receive this?').count()){ok=true;break;} }
  log('panel shown='+ok+' after ms '+(Date.now()-t0)); log('errors: '+ev.join(' ;; '));
  log((await L.lines(page,/photo|Everyone pictured|handoff|Media blocked|Could not|could not|unavailable/i)).join('|').slice(0,900));
  await L.shot(page,'dbg','review-wait');
}
