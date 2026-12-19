const L=require('./lib');(async()=>{for(const w of [390,1024]){const {b,p}=await L.ctx(w,w===390?844:768);await p.goto(L.BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1500);
let o=await L.audit(p,'NF01-'+w+'-signin');console.log(L.sum(o),'| small',o.smallList.join(';'),'| ar',await p.getByLabel('Email address').getAttribute('autocomplete'),await p.getByLabel('Password',{exact:true}).getAttribute('autocomplete'),await p.getByLabel('Email address').getAttribute('type'));
// error state: bad password
await p.getByLabel('Email address').fill('nobody-q93@example.test');await p.getByLabel('Password',{exact:true}).fill('wrongpass1');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(6000);
console.log(' bad login:',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live],[aria-invalid=true]')].map(e=>e.tagName+'/'+e.getAttribute('role')+'/inv='+e.getAttribute('aria-invalid')+':'+(e.innerText||'').slice(0,100))),'focus',await L.focused(p));
await p.screenshot({path:L.EV+'NF01-'+w+'-signin-error.png'});
await p.getByRole('button',{name:'Forgot password?'}).click();await p.waitForTimeout(1500);o=await L.audit(p,'NF01-'+w+'-forgot');console.log(L.sum(o),(await L.dump(p)).text.replace(/\n+/g,' | ').slice(40,300));
await p.goto(L.BASE+'/parent/signup',{waitUntil:'networkidle'});await p.waitForTimeout(1500);o=await L.audit(p,'NF01-'+w+'-parent-signup');console.log(L.sum(o));
await p.goto(L.BASE,{waitUntil:'networkidle'});await p.getByText('Create an account').first().click();await p.waitForTimeout(800);await p.getByLabel('Email address').fill('bad');await p.getByLabel('Password',{exact:true}).fill('123');await p.getByLabel('Confirm password').fill('124');await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(2500);
console.log(' signup errors:',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live],[aria-invalid=true]')].map(e=>e.tagName+'/'+e.getAttribute('role')+'/inv='+e.getAttribute('aria-invalid')+':'+(e.innerText||'').slice(0,100))),'focus',await L.focused(p));
o=await L.audit(p,'NF01-'+w+'-signup-error');console.log(L.sum(o));
await b.close()}})()
