// QA-DEF-4101 journeys on a fresh coach. q.n = iteration label. (a) create batch + student, open Students, roster lists the student. (b) save batch, go to Schedule: Add a class available at once.
export default async function({page,L,log,q}){
  const n=q.get('n'); const ev=[]; const T0=Date.now(); const TT=()=>String(Date.now()-T0).padStart(6); page.on('response',r=>{ if(/supabase\.co\/(rest|auth)/.test(r.url())&&(r.status()>=400||/\/students\?/.test(r.url()))) ev.push(TT()+' RESP '+r.status()+' '+r.url().replace(/^https:\/\/[^/]+\/(rest|auth)\/v1\//,'').slice(0,60)); }); page.on('console',m=>{ if(['error','warning'].includes(m.type())) ev.push(TT()+' CONSOLE '+m.type()+' '+m.text().slice(0,140)); }); page.on('framenavigated',f=>{ if(f===page.mainFrame()) ev.push(TT()+' NAVIGATED '+f.url().replace(/^https:\/\/[^/]+/,'')); }); page.on('requestfailed',r=>{ if(/supabase\.co/.test(r.url())) ev.push(TT()+' FAIL '+r.failure()?.errorText+' '+r.url().replace(/^https:\/\/[^/]+\/(rest|auth)\/v1\//,'').slice(0,60)); }); const bname='R4101 Batch '+n; const sname='Roster'+n+' Test'; const id='QA-DEF-4101'; const T=()=>Date.now();
  const load=(await import('node:os')).loadavg()[0].toFixed(2);
  // (b) first: save a batch then go straight to Schedule
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  { const b=page.getByRole('button',{name:'Back to students',exact:true}); if(await b.count()) await b.click(); }
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.getByRole('button',{name:'Create a batch',exact:true}).click();
  await page.getByLabel('Batch name',{exact:true}).fill(bname); const t0=T(); await page.getByRole('button',{name:'Save batch',exact:true}).click();
  await page.getByText(/Batch saved/).first().waitFor({timeout:60000}).catch(()=>log('no "Batch saved" text')); const tSaved=T()-t0;
  const txt=await L.text(page,2500); const wait=/Please wait for the save to finish/.test(txt);
  const t1=T(); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); const add=page.getByRole('button',{name:'Add a class',exact:true}); let enabled=false; for(let i=0;i<120&&!enabled;i++){ enabled=(await add.count())>0&&await add.isEnabled().catch(()=>false)&&(await add.getAttribute('aria-disabled'))!=='true'; if(!enabled) await page.waitForTimeout(250); } const tSched=T()-t1;
  log(`(b) iter ${n}: batch saved in ${tSaved} ms; "Please wait for the save to finish" shown=${wait}; Schedule > Add a class visible+enabled=${enabled} after ${tSched} ms; load1=${load}`); await L.shot(page,id,`b${n}-schedule-add-a-class`);
  // (a) create a student, open Students
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200);
  { const b=page.getByRole('button',{name:'Back to students',exact:true}); if(await b.count()) await b.click(); }
  await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.getByLabel('Student name',{exact:true}).fill(sname); await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+sname); await page.getByLabel('Guardian email',{exact:true}).fill(`qa-r3-q61-g${n}@example.test`);
  const cb=page.getByRole('checkbox',{name:new RegExp(bname)}).first(); if(await cb.count()) await cb.click();
  const t2=T(); await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.getByText(/Student saved/).first().waitFor({timeout:60000}).catch(()=>log('no "Student saved"')); const tSt=T()-t2;
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(800);
  const t3=T(); await page.getByRole('tab',{name:'Students',exact:true}).click(); { const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{}); }
  const row=page.getByRole('button',{name:'View profile for '+sname,exact:true}); await row.waitFor({timeout:60000}).catch(()=>{}); const listed=await row.count()>0; const tList=T()-t3;
  const t=await L.text(page,3000); const err=/roster could not be loaded|Reference: PP-/.test(t);
  log(`(a) iter ${n}: student saved in ${tSt} ms; roster lists ${sname}=${listed} after ${tList} ms; error banner=${err}; load1=${load}`); await row.scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,`a${n}-roster-lists-student`);
  const ab=ev.filter(e=>/FAIL net::ERR_ABORTED/.test(e)); log('trace: '+ev.filter(e=>!/FAIL net::ERR_ABORTED/.test(e)).join(' ; ')+' ;; ERR_ABORTED requests: '+ab.length+(ab.length?' first at '+ab[0].trim().split(' ')[0]+' ms':''));
}
