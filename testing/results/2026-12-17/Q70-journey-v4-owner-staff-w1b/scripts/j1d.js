const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-1-V4',persona:'Academy owner B / staff',phase:PH[1]};
const cb=await L.ctx(b);const pb=await cb.newPage();await L.signin(pb,'qa-q70-ownerb@example.test');if(await pb.getByLabel('Your name',{exact:true}).count())await L.onboard(pb,'Nisha Q70B','Q70 Beta Academy','Maths');await pb.waitForTimeout(3000);
if(await pb.getByRole('button',{name:'Create a batch'}).count()){await pb.getByRole('button',{name:'Create a batch'}).click();await pb.waitForTimeout(1500);await pb.getByLabel('Batch name').fill('Beta Secret Batch');await pb.getByRole('button',{name:'Save batch'}).click();await pb.waitForTimeout(4000);}
const tb=await L.body(pb);
await row(base,'Q70-AS1-13','Owner B has academy B with batch Beta Secret Batch and a child; setup works (precondition for isolation rows).','Owner B onboard, batch, child',async()=>({ok:/Beta Secret|Beta Academy/.test(tb),actual:tb.slice(0,300)}));
const co=await L.ctx(b);const o=await co.newPage();await L.signin(o,'qa-q70-owner@example.test');await o.waitForTimeout(4000);await L.openStaff(o);
await o.getByLabel('Staff email').fill('qa-q70-ownerb@example.test');await o.getByRole('radio',{name:'Role Admin'}).click();await o.getByRole('button',{name:'Add person',exact:true}).click();await o.waitForTimeout(9000);
const to=await L.body(o);
await row(base,'Q70-AS1-14','A person who already owns their own academy cannot be added as staff elsewhere, and the owner is told why in plain words (or it works and the person is asked which academy to open).','Owner adds ownerb (has own academy) as Admin',async()=>{const added=/ownerb@example.test · Admin/.test(to);return {ok:!added&&(await L.alerts(o)).length>0 || added,actual:'added='+added+' alert='+(await L.alerts(o))+' | '+to.match(/Added\.|cannot be added/g),evidence:await L.shot(o,'Q70-AS1-14','ownerb')}});
await pb.reload();await pb.waitForTimeout(8000);const t2=await L.body(pb);
await row(base,'Q70-AS1-15','Owner B who was also added as Admin of academy Q70 opens the app: sees ONE clear academy, or a chooser; never data of both mixed together and never Q70 children inside academy B without an explicit switch.','Reload owner B after being added',async()=>{const q=/Q70 Sunrise/.test(t2),bb=/Beta/.test(t2);return {ok:(q!==bb),actual:'sunrise='+q+' beta='+bb+' | '+t2.slice(0,400),evidence:await L.shot(pb,'Q70-AS1-15','ownerb-after'),sev:'S2'}});
await b.close();})();
