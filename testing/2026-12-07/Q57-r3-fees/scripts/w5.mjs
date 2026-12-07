export default async function({ctx,page,L,log}){
  const p=page;
  const goBatch=async()=>{ const bb=p.getByRole('button',{name:'Back to students',exact:true}); if(await bb.count()) await bb.first().click().catch(()=>{}); await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(2500); await p.getByRole('button',{name:'Batches',exact:true}).click(); await p.waitForTimeout(3500); await p.getByRole('button',{name:/Open batch Clay Juniors/}).first().click(); await p.waitForTimeout(2500); };
  await goBatch();
  for(const n of [300,301]){ await p.getByRole('textbox',{name:'Rent or booking note'}).fill('n'.repeat(n)); await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(2500); log(`note len ${n}: `+(await L.lines(p,/saved|300|could not/i,4000)).slice(0,2).join(' | ')); await L.shot(p,'coach-w4-business-Q7-002','note-len-'+n); }
  // Q7-015: type unsaved then reload
  await p.getByRole('textbox',{name:'Venue'}).fill('UNSAVED-Q57-VENUE'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000); await goBatch(); log('Q7-015 after reload venue field="'+await p.getByRole('textbox',{name:'Venue'}).inputValue()+'" ; notice: '+(await L.lines(p,/not saved|draft|unsaved|kept/i,4000)).slice(0,2).join(' | ')); await L.shot(p,'coach-w4-business-Q7-015','01-after-reload-unsaved');
  // restore
  await p.getByRole('textbox',{name:'Venue'}).fill('Studio A'); await p.getByRole('textbox',{name:'Rent or booking note'}).fill('Q57 ok'); await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(2000);
  await p.getByRole('button',{name:'Clear rental end',exact:true}).click().catch(()=>{}); await p.waitForTimeout(1500);
}
