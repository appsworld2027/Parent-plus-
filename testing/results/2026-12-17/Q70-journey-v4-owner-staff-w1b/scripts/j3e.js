const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-3-V4',persona:'Academy staff (coach role)',phase:PH[3]};
let c=await L.ctx(b);let p=await c.newPage();const errs=[];
p.on('response',async r=>{const u=r.url();if((u.includes('/rpc/')||u.includes('/rest/v1/'))&&r.status()>=400&&!/announcement_audience|list_pending/.test(u))errs.push(r.request().method()+' '+r.status()+' '+u.split('/v1/')[1].slice(0,50))});
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(10000);
await p.getByRole('button',{name:'Create a batch'}).click();await p.waitForTimeout(3000);
await p.getByLabel('Batch name').fill('Coach Made Batch');await p.getByRole('button',{name:'Save batch'}).click();await p.waitForTimeout(45000);const t2=await L.body(p);
await row(base,'Q70-AS3-07','A coach-role staff member (no batch rights in the matrix) cannot create a batch: the button is hidden, or the save is refused in plain words, and no batch is created.','Coach > Today > Create a batch > "Coach Made Batch" > Save batch',async()=>{const made=/Batch saved/.test(t2);return {ok:!made,actual:'batchSaved='+made+' errs='+errs.join(',')+' | '+t2.slice(0,450),evidence:await L.shot(p,'Q70-AS3-07','coachbatch'),sev:'S2'}});
await b.close();})();
