export default async function({ctx,page,L,log}){
  const p=page; const ev=[]; p.on('console',m=>{ if(m.type()==='error'||m.type()==='warning') ev.push(m.text().slice(0,200)); });
  const goBatch=async()=>{ const bb=p.getByRole('button',{name:'Back to students',exact:true}); if(await bb.count()) await bb.first().click().catch(()=>{}); await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(1500); await p.waitForTimeout(2500); await p.getByRole('button',{name:'Batches',exact:true}).click(); await p.waitForTimeout(3500); await p.getByRole('button',{name:/Open batch Clay Juniors/}).first().click(); await p.waitForTimeout(2500); };
  const seg=async()=>{ const t=await L.text(p,6000); const i=t.indexOf('Venue and rent'); return t.slice(i,i+520).replace(/\n/g,' | '); };
  await goBatch(); log('BASE: '+await seg()); await L.shot(p,'coach-w4-business-Q7-013','01-venue-rent-card');
  const rent=(d)=>p.getByRole('textbox',{name:'Rental end date'}).fill(d).then(()=>p.getByRole('button',{name:'Save rental end',exact:true}).click()).then(()=>p.waitForTimeout(2500));
  // Q7-001 negative
  await p.getByRole('textbox',{name:'Venue'}).fill(''); await p.getByRole('textbox',{name:'Rent or booking note'}).fill(''); await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(2500); log('Q7-001 empty venue save: '+await seg()); await L.shot(p,'coach-w4-business-Q7-001','01-empty-venue');
  await rent('abc'); log('Q7-001 rental "abc": '+await seg()); await L.shot(p,'coach-w4-business-Q7-001','02-letters-in-date');
  await rent('2020-01-01'); log('Q7-001 rental past 2020-01-01: '+await seg()); await L.shot(p,'coach-w4-business-Q7-001','03-past-date');
  // Q7-002 boundary: 45/46 days from 2026-12-07 => 2027-01-21 (45), 2027-01-22 (46)
  for(const d of ['2027-01-21','2027-01-22','2026-12-07','2027-02-30']){ await rent(d); log(`Q7-002 rental ${d}: `+await seg()); if(d!=='2027-02-30') await L.shot(p,'coach-w4-business-Q7-002','rental-'+d); }
  for(const n of [1,60,61,500,501,5000]){ await p.getByRole('textbox',{name:'Rent or booking note'}).fill('n'.repeat(n)); const v=await p.getByRole('textbox',{name:'Rent or booking note'}).inputValue(); await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(2200); log(`Q7-002 note len ${n}: kept in field=${v.length} :: ${(await L.lines(p,/saved|too long|up to|characters|could not/i,4000)).slice(0,2).join(' | ')}`); }
  await L.shot(p,'coach-w4-business-Q7-002','note-5000-chars');
  // Q7-005 security strings
  for(const s of ['<script>alert(1)</script>',"' OR 1=1 --"]){ await p.getByRole('textbox',{name:'Venue'}).fill(s); await p.getByRole('textbox',{name:'Rent or booking note'}).fill(s); await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(2500); }
  await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(7000); await goBatch(); const v=await p.getByRole('textbox',{name:'Venue'}).inputValue(); log('Q7-005 stored venue after reload (plain text field): '+v+' | dialogs seen: '+(await p.evaluate(()=>window.__dlg||0))); await L.shot(p,'coach-w4-business-Q7-005','01-script-string-inert');
  // Q7-006 resilience: offline during save
  await p.getByRole('textbox',{name:'Venue'}).fill('Studio A'); await p.getByRole('textbox',{name:'Rent or booking note'}).fill('Q57 offline test'); await ctx.setOffline(true); await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(3500); log('Q7-006 offline save: '+(await L.lines(p,/not saved|could not|try again|offline|saved/i,4000)).slice(0,3).join(' | ')); await L.shot(p,'coach-w4-business-Q7-006','01-offline-save'); await ctx.setOffline(false); await p.waitForTimeout(1500);
  await p.getByRole('button',{name:'Save venue note',exact:true}).click(); await p.waitForTimeout(3000); log('Q7-006 retry online: '+(await L.lines(p,/not saved|could not|saved/i,4000)).slice(0,2).join(' | ')); await L.shot(p,'coach-w4-business-Q7-006','02-retry-saved');
  log('console errors: '+JSON.stringify(ev.slice(0,5)));
}
