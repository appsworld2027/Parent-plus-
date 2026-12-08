const {sess,tab}=await import('./s.mjs?'+Date.now()); const fs=await import('node:fs');
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'parent');
  await page.waitForTimeout(2500); await page.getByRole('button',{name:'Prepare private class media 1'}).click(); await page.waitForTimeout(9000); log(JSON.stringify((await L.buttons(page)).filter(x=>/media|preview|Open/i.test(x)))); log(await page.locator('a').evaluateAll(es=>es.map(e=>(e.innerText||'').slice(0,40)+'>'+(e.href||'').slice(0,60)).filter(x=>/media|preview/i.test(x)).join(';')));
  log((await L.lines(page,/preview|expires|media|could not/i)).join('|').slice(0,500));
  const a=page.locator('a[href*="storage"]'); log('links: '+await a.count());
  if(await a.count()){ const href=await a.first().getAttribute('href'); fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q55/signed-url.txt',href); log('href host/path: '+href.replace(/^(https:\/\/[^/]+\/[^?]*).*$/,'$1').slice(0,160)); }
  await page.getByText(/Open private preview/).scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'core-class-media-X-034','01-parent-private-preview');
}
