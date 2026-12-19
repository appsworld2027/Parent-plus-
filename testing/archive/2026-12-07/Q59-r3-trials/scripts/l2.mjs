export default async function({page,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); await T.toListing(page);
  const A=(n)=>'a'.repeat(n);
  const cases={ 'Listing title':[3,80,81,2], 'Description':[20,1000,1001,19], 'Sport':[1,60,61], 'Age group':[1,60,61], 'Location':[1,120,121], 'Price note':[1,120,121] };
  const ids={'Listing title':'X-016','Description':'X-020','Sport':'X-024','Age group':'X-028','Location':'X-032','Price note':'X-036'};
  for(const [f,ns] of Object.entries(cases)){
    for(const n of ns){ await T.setAll(page,{[f]:A(n)}); const typed=(await page.getByLabel(f,{exact:true}).inputValue()).length; const r=await T.save(page);
      log(`${f} ${n}: typedKept=${typed} ok=${r.ok} errs=${r.errs.join('|').slice(0,50)}`); await L.shot(page,'provider-listing-publish-'+ids[f],`01-${f.split(' ')[0].toLowerCase()}-${n}`); }
  }
  // restore valid draft
  await T.setAll(page); const r=await T.save(page); log('restore ok='+r.ok);
}
