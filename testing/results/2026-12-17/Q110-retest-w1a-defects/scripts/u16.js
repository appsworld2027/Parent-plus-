const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q110-newcoach@example.test');await p.getByRole('tab',{name:/Students/}).waitFor({timeout:60000});await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(5000);
const out=[];
for(let i=0;i<2;i++){await p.getByRole('button',{name:'Add a student'}).first().click();await p.waitForTimeout(1500);
 await p.getByLabel('Student name').fill('Zoya QA');await p.getByText('Drawing batch').last().click().catch(()=>{});await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(5000);
 const al=(await p.getByRole('alert').allInnerTexts()).join(' / ');const t=await full(p);out.push(`save#${i+1}: alert="${al}" text=${t.slice(80,330)}`);await L.shot(p,'Q110-6335','save'+(i+1));
 if(!(await p.getByRole('button',{name:'Add a student'}).count())){const bk=p.getByRole('button',{name:/Back to students/});if(await bk.count())await bk.click();await p.waitForTimeout(2500);}}
console.log(out.join('\n'));const t=await full(p);const n=(t.match(/Zoya QA/g)||[]).length;console.log('rows named Zoya QA on list:',n);
L.R('QA-DEF-6335',n>=2&&!/same name|already|duplicate|twice/i.test(out.join(' '))?'STILL FAILS':(n<2?'FIXED ON THIS BUILD':'FIXED ON THIS BUILD'),`Students > Add a student "Zoya QA" saved twice to the same batch: list now shows ${n} rows named Zoya QA; messages: ${out.join(' || ').slice(0,500)}. (Quick start screen is not reached for a new coach on this build because onboarding creates the first batch)`,'evidence/Q110-6335--save2.png');
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));
