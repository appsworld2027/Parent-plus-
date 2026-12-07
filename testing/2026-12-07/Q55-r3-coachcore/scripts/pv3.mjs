const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'parent');
  await page.waitForTimeout(2500); await page.getByRole('button',{name:'Prepare private class media 1'}).click(); await page.getByText(/Open private preview/).waitFor({timeout:30000});
  const href=await page.locator('a[href*="storage"]').first().getAttribute('href'); const t0=Date.now();
  const f=async()=>{ const r=await fetch(href); const b=await r.arrayBuffer(); return `${((Date.now()-t0)/1000).toFixed(0)}s after link shown: HTTP ${r.status} ${r.headers.get('content-type')} ${b.byteLength} bytes`; };
  log('signed link, no auth header: '+await f()); await page.waitForTimeout(40000); log(await f()); await page.waitForTimeout(40000); log(await f());
  const tok=href.match(/token=([^&]+)/)[1]; const pl=JSON.parse(Buffer.from(tok.split('.')[1],'base64url').toString()); log('token exp-iat seconds: '+(pl.exp-pl.iat));
}
