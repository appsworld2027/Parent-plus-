export default async function({S,L,log,q,pw}){ const r=q.get('role'); const p=S[r].page; const parent=r.startsWith('parent');
 await p.goto(L.BASE+(parent?'/parent':'/'),{waitUntil:'networkidle'}); await p.waitForTimeout(1500);
 if(await p.getByLabel('Email address',{exact:true}).count()){ await p.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); }
 if(parent) await p.getByRole('tab',{name:/Parent (Explore|Home)/}).first().waitFor({timeout:90000}); else await L.waitToday(p); log(r+' in'); }
