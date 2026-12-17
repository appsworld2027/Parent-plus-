const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,800);
await p.goto(L.BASE,{waitUntil:'networkidle'});
// AUTH-02
let reqs=0;p.on('request',r=>{if(r.url().includes('supabase.co'))reqs++});
await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(1000);console.log('EMPTY SIGNIN:',(await L.body(p,700)).split('\n').filter(l=>/enter|valid|password/i.test(l)).join('|'),'reqs',reqs);
await p.getByLabel('Email address').fill('not-an-email');await p.getByLabel('Password',{exact:true}).fill('x');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(1000);console.log('BAD EMAIL:',(await L.body(p,700)).split('\n').filter(l=>/enter|valid/i.test(l)).join('|'),'reqs',reqs);
// keyboard order
await p.reload({waitUntil:'networkidle'});const seq=[];
for(let i=0;i<9;i++){await p.keyboard.press('Tab');seq.push(await p.evaluate(()=>{const e=document.activeElement;return e===document.body?'BODY':(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.tagName).slice(0,24).replace(/\n/g,' ')}));}
console.log('TAB ORDER:',seq.join(' > '));
// Space/Enter on checkbox is on onboarding; skip. Failed sign in focus
await p.getByLabel('Email address').fill('qa-q118-nobody@example.test');await p.getByLabel('Password',{exact:true}).fill('wrongpass1');
await p.getByLabel('Password',{exact:true}).press('Enter');await p.waitForTimeout(30000);
console.log('FAILED SIGNIN body:',(await L.body(p,500)).replace(/\n/g,'|'));
console.log('FOCUS after:',await p.evaluate(()=>{const e=document.activeElement;return e===document.body?'BODY':e.tagName+'|'+(e.innerText||e.getAttribute('aria-label')||'').slice(0,30)}));
console.log('ALERT roles:',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status]')].map(e=>e.getAttribute('role')+':'+e.innerText.slice(0,60))));
await b.close();
const z=await L.ctx(195,422,{deviceScaleFactor:2});await z.p.goto(L.BASE,{waitUntil:'networkidle'});await z.p.screenshot({path:L.EV+'un2-signin-200.png'});
console.log('ZOOM hscroll',await z.p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1));await z.b.close();
const s=await L.ctx(390,844);await s.p.goto(L.BASE,{waitUntil:'networkidle'});await s.p.getByText('Sign up as a Parent').first().click();await s.p.waitForTimeout(1200);console.log('PARENT SIGNUP:',await L.body(s.p,500));await s.b.close();
})()
