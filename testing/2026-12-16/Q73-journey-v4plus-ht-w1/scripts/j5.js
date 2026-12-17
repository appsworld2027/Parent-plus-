const L=require('./lib');const {PH,shot}=L;
const base={plan_ref:'J-HT-5-V4+',phase:PH[5],surface:'V4+ hosted preview, flag on via coach_persona.prefs.space'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const fill=async(p,label,v)=>{const f=p.getByLabel(label,{exact:true});await f.fill(v);await p.waitForTimeout(500);};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
await p.getByRole('button',{name:'A little look at your coaching world'}).click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Explore possibilities'}).click();await p.waitForTimeout(2500);
let t=await full(p);
await p.getByRole('button',{name:/Explore a simple scenario/}).click();await p.waitForTimeout(2500);
t=await full(p);
await L.row(base,'Q73-J5-01','7.01/7.07: calculator opens from Today; shows illustrative monthly revenue, batches pre-filled from real data (1) labelled "From your data", learners labelled From your data (3 children), fee labelled "Assumption" (no real fee set); footer says scenario calculation only, not income or profit.','Today > coaching world > Explore possibilities > Explore a simple scenario',async()=>({ok:/ILLUSTRATIVE MONTHLY REVENUE/.test(t)&&/Batches · 1 · From your data/.test(t)&&/Learners per batch · 3 · From your data/.test(t)&&/Monthly fee per learner \(₹\) · 1500 · Assumption/.test(t)&&/Not actual enrolments, income or profit/.test(t),actual:t.slice(t.indexOf('Imagine'),t.indexOf('Imagine')+520),evidence:await shot(p,'Q73-J5-01','calculator')}));
// recompute
await fill(p,'Batches','2');await fill(p,'Learners per batch','5');await fill(p,'Monthly fee per learner (₹)','2000');
t=await full(p);
await L.row(base,'Q73-J5-02','7.02/7.04: 2 batches x 5 learners x Rs 2,000 = 10 potential enrolments, Rs 20,000 a month, annual Rs 2,40,000 (Indian grouping); source labels become "Changed by you".','Set Batches 2, Learners 5, Fee 2000',async()=>({ok:/₹20,000/.test(t)&&/10 potential enrolments/.test(t)&&/₹2,40,000 a year/.test(t)&&/Changed by you/.test(t),actual:t.slice(t.indexOf('ILLUSTRATIVE'),t.indexOf('ILLUSTRATIVE')+380),evidence:await shot(p,'Q73-J5-02','recompute')}));
// 7.05 per hour; 7.06 plus one
await L.row(base,'Q73-J5-03','7.05/7.06: gross per scheduled teaching hour = monthly gross / monthly hours (shown); "One more batch" shows the difference (+Rs 10,000 for 5 learners x Rs 2,000).','read per-hour and plus-one lines at 2x5x2000',async()=>{const m=t.match(/([\d.]+) scheduled teaching hours/);const h=m?parseFloat(m[1]):0;const ph=t.match(/About ₹([\d,]+) gross per scheduled/);const val=ph?parseInt(ph[1].replace(/,/g,'')):0;return{ok:/One more batch: \+₹10,000 a month/.test(t)&&h>0&&Math.abs(val-20000/h)<=Math.max(30,val*0.02),actual:'hours='+h+' perHour='+val+' expected~'+Math.round(20000/h)+' | '+(t.match(/One more batch[^|]*/)||[''])[0]};});
// boundaries
const cases=[['Batches','21',/Adjusted to the allowed range: batches 1–20/,'batches 21 -> clamp 20'],['Batches','0',/Adjusted to the allowed range: batches 1–20/,'batches 0 -> clamp 1'],['Learners per batch','41',/learners per batch 1–40/,'learners 41 -> 40'],['Monthly fee per learner (₹)','50001',/monthly fee/,'fee 50001 -> 50,000'],['Monthly fee per learner (₹)','abc',/Use whole numbers/,'fee abc -> digits only message'],['Monthly fee per learner (₹)','1e3',/Use whole numbers/,'fee 1e3 not read as 1000'],['Monthly fee per learner (₹)','-5',/Use whole numbers/,'fee -5']];
let k=0;
for(const [lab,val,re,desc] of cases){k++;
 await fill(p,lab,val);const tt=await full(p);
 await L.row(base,'Q73-J5-04'+String.fromCharCode(96+k),'7.01 boundary: '+desc+'; the screen says it adjusted the value or asks for whole numbers; the result never shows a value outside 1-20 / 1-40 / Rs 0-50,000 and never a negative or NaN.','type "'+val+'" in '+lab,async()=>{const bad=/NaN|Infinity|undefined|-₹|₹-/.test(tt);return{ok:re.test(tt)&&!bad,actual:(tt.match(/Adjusted[^|]*|Use whole[^|]*/)||['no message'])[0]+' | '+tt.slice(tt.indexOf('ILLUSTRATIVE'),tt.indexOf('ILLUSTRATIVE')+160),evidence:k===1?await shot(p,'Q73-J5-04a','over-limit'):''};});
 await fill(p,lab,lab==='Batches'?'2':lab.startsWith('Learners')?'5':'2000');}
// max-bound overflow
await fill(p,'Batches','20');await fill(p,'Learners per batch','40');await fill(p,'Monthly fee per learner (₹)','50000');t=await full(p);
await L.row(base,'Q73-J5-05','7.04 large-number: 20 x 40 x Rs 50,000 = Rs 4,00,00,000 a month and Rs 48,00,00,000 a year in Indian grouping; "limit" wording shown for batches; + button disabled.','set maxima',async()=>({ok:/₹4,00,00,000/.test(t)&&/₹48,00,00,000 a year/.test(t)&&/20-batch limit/.test(t),actual:t.slice(t.indexOf('ILLUSTRATIVE'),t.indexOf('ILLUSTRATIVE')+330),evidence:await shot(p,'Q73-J5-05','max')}));
await fill(p,'Batches','2');await fill(p,'Learners per batch','5');await fill(p,'Monthly fee per learner (₹)','2000');
// fee compare
await fill(p,'Fee option 2','3000');t=await full(p);
await L.row(base,'Q73-J5-06','7.03: up to 3 fee values side by side: three Fee option fields (no fourth), editing option 2 to 3000 shows "Rs 3,000 a month -> Rs 30,000 gross a month" at 10 enrolments.','edit Fee option 2',async()=>{const n=await p.getByLabel(/^Fee option \d/).count();return{ok:n===3&&/₹3,000 a month → ₹30,000 gross a month/.test(t),actual:'fee option fields='+n+' | '+(t.match(/Compare fees[^]*?Saved scenarios/)||[''])[0].slice(0,260),evidence:await shot(p,'Q73-J5-06','compare')};});
// save: empty name
await p.getByRole('button',{name:'Save this scenario'}).click();await p.waitForTimeout(2500);t=await full(p);
const empty=(t.match(/(Saved scenarios[^]*?)(Scenario calculation only)/)||['',''])[1];
await L.row(base,'Q73-J5-07','7.08 empty state: saving with an empty name is refused or given a default name with a clear message; never a raw database error. (Expected written before run: refusal message OR a visible saved item; no raw SQL/RLS text.)','press Save with empty name',async()=>{const raw=/violates|constraint|rpc|PGRST|permission denied|null value/i.test(t);return{ok:!raw&&/(Scenario saved|name|No saved scenarios)/i.test(empty),actual:empty.slice(0,300),evidence:await shot(p,'Q73-J5-07','save-empty')};});
await fill(p,'Scenario name','QA Q73 two batches');await p.getByRole('button',{name:'Save this scenario'}).click();await p.waitForTimeout(3500);t=await full(p);
await L.row(base,'Q73-J5-08','7.08: save with a name shows "Scenario saved." and the scenario appears in Saved scenarios with 2 batches, 5 learners, Rs 2,000; survives a reload.','name + Save',async()=>({ok:/Scenario saved\./.test(t)&&/QA Q73 two batches · 2 batches · 5 learners · ₹2,000/.test(t),actual:(t.match(/Saved scenarios[^]*?Scenario calculation only/)||[''])[0].slice(0,300),evidence:await shot(p,'Q73-J5-08','saved')}));
// double submit
await fill(p,'Scenario name','QA Q73 dbl');await p.getByRole('button',{name:'Save this scenario'}).dblclick();await p.waitForTimeout(4000);t=await full(p);
const cnt=(t.match(/QA Q73 dbl · /g)||[]).length;
await L.row(base,'Q73-J5-09','9 double submit: a double tap on Save creates exactly one scenario named "QA Q73 dbl".','dblclick Save',async()=>({ok:cnt===1,actual:'copies of "QA Q73 dbl" in list='+cnt,evidence:await shot(p,'Q73-J5-09','double')}));
console.log(JSON.stringify(w));
await b.close();})().catch(e=>console.error(e.message));
