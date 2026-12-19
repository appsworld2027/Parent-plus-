import * as R from './rv.mjs';
const b=await R.launch(); const [c,p]=await R.signin(b);
await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1200); await p.getByText('Staff and roles',{exact:true}).first().click(); await p.waitForTimeout(2500);
await p.getByLabel('Staff email',{exact:true}).fill(R.em('staff')); await p.getByRole('button',{name:'Coach',exact:true}).click().catch(()=>{});
const cb=p.getByRole('checkbox',{name:/Rv Clay Juniors/}).first(); if(await cb.count()) await cb.click();
await p.getByRole('button',{name:'Add person',exact:true}).click(); await p.waitForTimeout(3500);
console.log((await R.text(p,6000)).split('\n').filter(l=>/added|could not|Coach|staff|invite|sign up/i.test(l)).slice(0,6).join(' | ')); await R.shot(p,'coach-needs-you-CP7.1-P','R00-staff-added');
await b.close();
