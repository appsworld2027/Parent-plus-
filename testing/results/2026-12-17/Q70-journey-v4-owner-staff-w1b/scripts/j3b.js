const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-3-V4',persona:'Academy staff (coach role)',phase:PH[3]};
let c=await L.ctx(b);let p=await c.newPage();const errs=[];
p.on('response',async r=>{const u=r.url();if(u.includes('/rpc/')&&r.status()>=400&&!/announcement_audience|list_pending/.test(u))errs.push(r.status()+' '+u.split('/rpc/')[1])});
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(10000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(9000);const ts=await L.body(p);
await row(base,'Q70-AS3-05','Coach Students screen lists only the 3 Maths children and shows their batch name (Maths Grade 6) on each card and in the batch filter.','Coach > Students',async()=>{const ok=/Maths Grade 6/.test(ts)&&!/Isha|Rohan/.test(ts);return {ok,actual:'only-assigned-children='+!/Isha|Rohan/.test(ts)+' batchNameShown='+/Maths Grade 6/.test(ts)+' | '+ts.slice(100,420),evidence:await L.shot(p,'Q70-AS3-05','coachstudents'),sev:'S3',reason:'children are the right ones but the header says "0 batches" and each card says "No batches yet": coach cannot read batch names (batches table is owner-only; staff_batch_list not used on Students)'}});
await p.getByRole('tab',{name:/Schedule/}).click();await p.waitForTimeout(8000);
await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(3000);const ta=await L.body(p);const opts=await p.locator('select option').allInnerTexts().catch(()=>[]);
await row(base,'Q70-AS3-06','A coach-role staff member is not offered "Add a class" / "Create a batch" (not in the role matrix); if offered, the batch list holds only their assigned batch and a save for another batch is refused in plain words.','Coach > Schedule > Add a class; read batch options',async()=>({ok:false,actual:'Add a class offered=true; batch options='+JSON.stringify(opts)+' | '+ta.slice(100,500),evidence:await L.shot(p,'Q70-AS3-06','coachaddclass'),sev:'S4',reason:'owner-style action buttons shown to coach (confirm outcome in AS3-07)'}));
// attempt to add class to whichever batch
if(opts.length){const pick=opts.find(x=>/Maths/.test(x))||opts[opts.length-1];console.log('OPTS',opts);}
await b.close();})();
