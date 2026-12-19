import * as R from './rv.mjs';
const b=await R.launch();
{ const c=await R.ctx(b); const p=await c.newPage(); await p.goto(R.BASE,{waitUntil:'networkidle'});
  await p.getByRole('button',{name:'Create an account',exact:true}).click(); await p.waitForTimeout(800);
  await p.getByLabel('Email address',{exact:true}).fill(R.em('staff')); await p.getByLabel('Password',{exact:true}).fill(R.PW);
  const cf=p.getByLabel(/Confirm password/i); if(await cf.count()) await cf.fill(R.PW);
  await p.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click(); await p.waitForTimeout(8000); console.log('staff signup:',(await R.text(p,300)).replace(/\n/g,' | ')); await c.close(); }
const [c,p]=await R.signin(b);
await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1200); await p.getByText('Staff and roles',{exact:true}).first().click(); await p.waitForTimeout(2500);
await p.getByLabel('Staff email',{exact:true}).fill(R.em('staff')); await p.getByRole('button',{name:'Coach',exact:true}).click().catch(()=>{});
const cb=p.getByRole('checkbox',{name:/Rv Clay Juniors/}).first(); console.log('cb',await cb.count()); if(await cb.count()) await cb.click();
await p.getByRole('button',{name:'Add person',exact:true}).click(); await p.waitForTimeout(3500);
console.log((await R.text(p,6000)).split('\n').filter(l=>/added|could not|Coach|staff|invite|No admins/i.test(l)).slice(0,8).join(' | ')); await R.shot(p,'coach-needs-you-CP7.1-P','R00-staff-added');
await b.close();
