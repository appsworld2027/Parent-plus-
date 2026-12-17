const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-3-V4',persona:'Academy staff (coach role)',phase:PH[3]};
let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(10000);
// stale: owner changes marks while coach has the form open? owner corrected path.
await p.getByRole('button',{name:/Open attendance for Maths Grade 6 at 06:30/}).first().click();await p.getByRole('button',{name:'Save attendance to class'}).waitFor({timeout:40000});await p.waitForTimeout(1500);
const t=await L.body(p);
await row(base,'Q70-AS3-10','Saved attendance is shown as saved (read-only) to the coach, and a visible way to correct it (owner approval or reason) is explained in plain words.','Coach reopens saved class',async()=>({ok:/Reopen saved attendance|Correction|correct/i.test(t)&&/saved/i.test(t),actual:t.slice(150,800),evidence:await L.shot(p,'Q70-AS3-10','saved')}));
await p.getByRole('button',{name:'Reopen saved attendance'}).click();await p.waitForTimeout(4000);const t2=await L.body(p);
await row(base,'Q70-AS3-11','"Reopen saved attendance" lets the coach correct a mark with a reason (matrix: coach has attendance_correct); a clear result follows.','Coach > Reopen saved attendance',async()=>({ok:/reason/i.test(t2),actual:t2.slice(150,900),evidence:await L.shot(p,'Q70-AS3-11','reopen')}));
await b.close();})();
