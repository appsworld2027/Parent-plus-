export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const B=await newCtx([390,844]); const p=B.page; const h=L.hdrs(p);
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff')); await p.getByLabel('Password',{exact:true}).fill(A.staff.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).waitFor({timeout:60000});
  const openC=async()=>{ await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).click(); await p.waitForTimeout(2500); };
  await openC(); const note=async()=>{ await p.waitForTimeout(3000); const t=await L.text(p,1500); return sw(t.slice(0,420)); };
  // partial roster
  await p.getByRole('radio',{name:'Aarav Test present'}).click(); await p.getByRole('radio',{name:'Kiara Test late'}).click(); await p.getByRole('button',{name:'Save attendance',exact:true}).click(); out('as-partial-save',await note()); await L.cshot(p,'as-partial');
  await p.getByRole('radio',{name:'Ria Test absent'}).click(); await p.getByRole('button',{name:'Save attendance',exact:true}).dblclick(); out('as-full-save',await note()); await L.cshot(p,'as-saved');
  // owner view: history
  await L.menu(page,'Reports'); 
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500); out('owner-schedule',sw((await L.text(page,900)))); 
  // staff: reopen class and try to change saved attendance
  await p.reload({waitUntil:'networkidle'}); await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).waitFor({timeout:60000}); await openC(); out('as-reopen',sw((await L.text(p,700)))); 
  const rs=await p.getByRole('radio',{name:'Ria Test present'}).count(); if(rs){ await p.getByRole('radio',{name:'Ria Test present'}).click(); await p.getByRole('button',{name:'Save attendance',exact:true}).click(); out('as-change-saved',await note()); await L.cshot(p,'as-change-refused'); }
  // RPC probes as assistant
  out('rpc-assistant-classes',await L.rpc(p,h,'assistant_classes',{from_ts:new Date(Date.now()-864e5*30).toISOString(),to_ts:new Date(Date.now()+864e5*30).toISOString()}));
  out('rpc-assistant-my-access',await L.rpc(p,h,'assistant_my_access',{}));
  out('rest-students-as-assistant',await L.rpc(p,h,'',null,{method:'GET',path:'rest/v1/students?select=*&limit=3'}));
  out('rest-fees-as-assistant',await L.rpc(p,h,'',null,{method:'GET',path:'rest/v1/fee_payments?select=*&limit=3'}));
  out('rpc-grant-as-assistant',await L.rpc(p,h,'grant_assistant',{target_academy:'00000000-0000-0000-0000-000000000000',assistant_email:'x@example.test',batch_ids:[],valid_days:5}));
  out('rpc-anon-assistant-classes',await L.rpc(p,h,'assistant_classes',{from_ts:new Date().toISOString(),to_ts:new Date().toISOString()},{anon:true}));
  // owner removes assistant
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles'); await page.getByRole('button',{name:/^Remove qa-r3-q52-staff/}).click(); await page.waitForTimeout(2500); let t=await L.text(page,1800); out('owner-after-remove',sw(t.slice(t.search(/Assistants/),t.search(/Assistants/)+260))); await L.cshot(page,'st-removed');
  out('rpc-assistant-classes-after-remove',await L.rpc(p,h,'assistant_classes',{from_ts:new Date(Date.now()-864e5*30).toISOString(),to_ts:new Date(Date.now()+864e5*30).toISOString()}));
  await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(4000); out('as-after-removed-ui',sw((await L.text(p,600)))); await L.cshot(p,'as-after-removed');
  await B.browser.close();
}
