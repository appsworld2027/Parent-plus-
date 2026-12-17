const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-3-V4',persona:'Academy owner then coach-role staff',phase:PH[3]};
let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,`qa-q70-owner@example.test`);await p.waitForTimeout(10000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(8000);
await p.getByRole('button',{name:'View profile for Aarav Q70'}).click();await p.waitForTimeout(5000);

const to=await L.body(p);
await row(base,'Q70-AS3-12','Owner saves a safety note on Aarav; the profile shows it.','Owner > Aarav profile > Safety note > Save',async()=>({ok:/Safety fact \(private to staff\): Peanut/.test(to),actual:to.slice(0,500),evidence:await L.shot(p,'Q70-AS3-12','ownernote')}));
await c.close();c=await L.ctx(b);p=await c.newPage();
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(10000);
await p.getByRole('button',{name:/Open attendance for Maths Grade 6 at 06:30/}).first().click();await p.getByRole('button',{name:'Save attendance to class'}).waitFor({timeout:40000});await p.waitForTimeout(2500);
const ta=await L.body(p);
await row(base,'Q70-AS3-13','The coach assigned to Maths sees Aarav\'s safety note (peanut allergy) on the attendance screen or in the child profile before the class (child safety).','Coach opens Maths attendance',async()=>({ok:/Peanut|allerg/i.test(ta),actual:'noteVisible='+/Peanut|allerg/i.test(ta)+' | '+(ta.match(/Safety flags[^|]*/)||[''])[0],evidence:await L.shot(p,'Q70-AS3-13','coachatt'),sev:'S2'}));
await p.getByRole('button',{name:'Back to classes'}).click().catch(()=>{});await p.waitForTimeout(2000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(9000);await p.getByRole('button',{name:'View profile for Aarav Q70'}).click();await p.waitForTimeout(6000);const tp=await L.body(p);
await row(base,'Q70-AS3-14','Opening Aarav\'s profile as coach (the screen tells the coach to "open the child to check") shows the safety note.','Coach > Students > Aarav profile',async()=>({ok:/Peanut|allerg/i.test(tp),actual:'noteVisible='+/Peanut|allerg/i.test(tp)+' | '+tp.slice(0,600),evidence:await L.shot(p,'Q70-AS3-14','coachprofile'),sev:'S2'}));
await b.close();})();
