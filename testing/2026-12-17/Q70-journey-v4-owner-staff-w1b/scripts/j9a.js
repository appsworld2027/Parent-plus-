const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AO-9-V4',persona:'Academy owner (two devices)',phase:PH[9]=PH[9]||'9 Failure and recovery'};
const open=async(email,lab)=>{const c=await L.ctx(b);const p=await c.newPage();await L.signin(p,email);await p.waitForTimeout(12000);await L.openAtt(p,lab);return {c,p};};
const A=await open('qa-q70-owner@example.test',/Open attendance for Maths Grade 6 at 08:00/);
const B=await open('qa-q70-owner@example.test',/Open attendance for Maths Grade 6 at 08:00/);
for(const n of ['Aarav','Diya','Kabir'])await A.p.getByRole('radio',{name:`${n} Q70: present`}).click();
for(const n of ['Aarav','Diya','Kabir'])await B.p.getByRole('radio',{name:`${n} Q70: absent`}).click();
await A.p.getByRole('button',{name:'Save attendance to class'}).click();await A.p.waitForTimeout(7000);const ta=await L.body(A.p);
await row(base,'Q70-AO9-01','Device A saves all-present for the 08:00 class: saved message with Present: 3.','Two tabs open on same class; tab A marks all present > Save',async()=>({ok:/Present: 3/.test(ta),actual:ta.slice(0,200),evidence:await L.shot(A.p,'Q70-AO9-01','tabA')}));
await B.p.getByRole('button',{name:'Save attendance to class'}).click();await B.p.waitForTimeout(9000);const tb=await L.body(B.p);const al=await L.alerts(B.p);
await row(base,'Q70-AO9-02','Device B (opened before A saved) saves all-absent: the app must not silently overwrite A: it says the class changed on another device and shows the current marks, or asks for a reason to correct.','Tab B marks all absent > Save after A saved',async()=>{const stale=/another device|changed|refresh|already|reason|correct/i.test(al+tb.slice(0,300));return {ok:stale&&!/Absent: 3/.test(tb.slice(0,300)),actual:'alert='+al+' | '+tb.slice(0,400),evidence:await L.shot(B.p,'Q70-AO9-02','tabB'),sev:'S2'}});
// verify db state via reload on third context
const C=await open('qa-q70-owner@example.test',/Open attendance for Maths Grade 6 at 08:00/);
const st=await C.p.evaluate(()=>[...document.querySelectorAll('[role=radio]')].filter(e=>e.getAttribute('aria-checked')==='true').map(e=>e.getAttribute('aria-label')));
await row(base,'Q70-AO9-03','After the two saves, a fresh load shows one consistent final state that equals what the screens last said (no mixed marks).','Open class in a third context',async()=>({ok:st.length===3&&(st.every(x=>/present/.test(x))||st.every(x=>/absent/.test(x))),actual:JSON.stringify(st),evidence:await L.shot(C.p,'Q70-AO9-03','final')}));
await b.close();})();
