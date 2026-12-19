const L=require('./lib');const {row,shot,body,goTab,PH}=L;const base={plan_ref:'J-AO-2-V4',phase:PH[2]};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await L.ready(p);
const kids=[['Aarav Junior Q69','7','Meena Q69','qa-q69-parent1@example.test'],['Diya Junior Q69','9','','']];
for(const [i,k] of kids.entries()){
await goTab(p,'Students');await p.waitForTimeout(2500);await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1200);
await row(base,'Q69-J2-18'+'ab'[i],`Child ${k[0]} saved into Junior Skating within 5 s and visible in the roster for that batch.`,'Add a student > fields > Junior Skating > Save student',async()=>{await p.getByLabel('Student name').fill(k[0]);await p.getByLabel('Age (optional)').fill(k[1]);if(k[2]){await p.getByLabel('Guardian name').fill(k[2]);await p.getByLabel('Guardian email').fill(k[3]);await p.getByLabel('Guardian phone').fill('9876500001');}
await p.getByText('Junior Skating').last().click();await p.waitForTimeout(500);const t0=Date.now();await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForFunction(n=>document.body.innerText.includes(n)&&!/Saving/.test(document.body.innerText)&&!/Add a student/.test(document.body.innerText),k[0],{timeout:45000}).catch(()=>{});const ms=Date.now()-t0;await p.waitForTimeout(2000);const t=await body(p);const s=await shot(p,'Q69-J2-18'+'ab'[i],'saved');return {ok:t.includes(k[0])&&ms<5000,actual:'ms='+ms+' '+t.slice(100,500),evidence:s,reason:ms>=5000?'slow':'',sev:'S4'};});}
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
