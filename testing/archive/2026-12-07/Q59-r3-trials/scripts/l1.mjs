export default async function({page,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); await T.toListing(page);
  log('initial: '+(await L.text(page,500)).replace(/\n+/g,' | ').slice(100,420)); await L.shot(page,'provider-listing-publish-X-002','01-empty-draft-form');
  // X-003 invalid: all empty save
  for(const f of T.F) await page.getByLabel(f,{exact:true}).fill('');
  let r=await T.save(page); log('empty save: '+JSON.stringify(r)); await L.shot(page,'provider-listing-publish-X-003','01-empty-save-errors');
  // spaces only per field
  for(const f of T.F){ await T.setAll(page,{[f]:'     '}); r=await T.save(page); log('spaces in '+f+': ok='+r.ok+' errs='+r.errs.join('|')); if(f==='Listing title') await L.shot(page,'provider-listing-publish-X-015','01-title-spaces'); }
  // empty per field
  for(const f of T.F){ await T.setAll(page,{[f]:''}); r=await T.save(page); log('empty '+f+': ok='+r.ok+' errs='+r.errs.length); }
  // reload shows nothing saved?
  await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(500);
}
