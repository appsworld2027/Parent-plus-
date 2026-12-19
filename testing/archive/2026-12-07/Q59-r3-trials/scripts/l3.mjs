export default async function({page,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); await T.toListing(page);
  const valid=['Test value one','  Test spaced  ','आरव शर्मा',"Zoë O'Neil-D’Souza",'q59 Clay & "quotes" 100%'];
  const ids={'Listing title':'X-017','Description':'X-021','Sport':'X-025','Age group':'X-029','Location':'X-033','Price note':'X-037'};
  for(const [i,v] of valid.entries()){
    const o={}; for(const f of T.F) o[f]= f==='Description'? ('q59 desc '+v+' padded to 20+ characters') : v;
    await T.setAll(page,o); const r=await T.save(page);
    await page.reload({waitUntil:'domcontentloaded'}); await T.toListing(page); await page.waitForTimeout(1200);
    const got=await T.vals(page); const same=T.F.map(f=>got[f]===(f==='Description'?o[f].trim():o[f].trim())?'Y':'N').join('');
    log(`valid[${i}] ${JSON.stringify(v)} errs=${r.errs.length} reloadSame=${same}`);
    if(i===2||i===3) for(const [f,id] of Object.entries(ids)) await L.shot(page,'provider-listing-publish-'+id,`01-valid-unicode-${i}`);
  }
  // security probes per field (others valid)
  const probes=['<script>alert(1)</script>',"Robert'); DROP TABLE students;--",'<img src=x onerror=alert(1)>','=1+1'];
  let dialogs=0; page.on('dialog',async d=>{dialogs++; await d.dismiss();});
  const sid={'Listing title':'X-018','Description':'X-022','Sport':'X-026','Age group':'X-030','Location':'X-034','Price note':'X-038'};
  for(const f of T.F){ const res=[]; for(const p of probes){ await T.setAll(page,{[f]:f==='Description'?p+' padded out to be long enough':p}); const r=await T.save(page); res.push(r.errs.length?'rej':'sav'); }
    await page.reload({waitUntil:'domcontentloaded'}); await T.toListing(page); await page.waitForTimeout(1000); const got=await T.vals(page);
    log(`probe ${f}: ${res.join(',')} after reload value=${JSON.stringify(got[f]).slice(0,50)} imgOnerror=${await page.locator('img[src="x"]').count()} dialogs=${dialogs}`); await L.shot(page,'provider-listing-publish-'+sid[f],'01-probe-saved'); }
  await T.setAll(page); await T.save(page);
}
