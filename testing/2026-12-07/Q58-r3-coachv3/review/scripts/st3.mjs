import * as R from './rv.mjs';
const b=await R.launch(); const [c,p]=await R.signin(b,'staff');
await p.waitForTimeout(6000); const t=await R.text(p,2500); console.log('TODAY:',t.replace(/\n/g,' | ').slice(0,900)); await R.shot(p,'coach-needs-you-CP7.1-P','R01-staff-today');
let rq=[]; p.on('response',r=>{if(/get_coach_families/.test(r.url()))rq.push(r.status())});
await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(5000); console.log('STUDENTS:',(await R.text(p,800)).replace(/\n/g,' | ')); await R.shot(p,'coach-needs-you-CP7.1-P','R02-staff-students');
await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1200); await p.getByText('Families',{exact:true}).first().click().catch(()=>{}); await p.waitForTimeout(5000); console.log('FAM:',(await R.text(p,600)).replace(/\n/g,' | '),rq);
await b.close();
