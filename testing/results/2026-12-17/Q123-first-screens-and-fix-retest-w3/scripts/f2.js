const L=require('./lib');
(async()=>{
const PW=L.PW;
await fetch(L.SB+'/auth/v1/signup',{method:'POST',headers:{apikey:L.KEY,'content-type':'application/json'},body:JSON.stringify({email:'qa-q123-exists@example.test',password:PW})}).then(r=>console.log('pre-signup',r.status));
const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const info=async()=>({alerts:(await p.getByRole('alert').allInnerTexts().catch(()=>[])).map(s=>s.replace(/\n/g,' ')),dialogs:await p.locator('[role=dialog],[aria-modal=true]').count()});
const pass=async id=>{console.log(id,(await L.body(p)).slice(60,700),JSON.stringify(await info()));};
// wrong password existing
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-exists@example.test');await p.getByLabel('Password',{exact:true}).fill('WrongPass#9999');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(5000);await pass('FS03 wrong pw');await L.shot(p,'Q123-FS-03','wrong-password');
// invalid email format
await p.getByRole('textbox',{name:'Email address'}).fill('not-an-email');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(1500);await pass('FS03b bad email');
// create account screen
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(800);await pass('FS04 signup screen');await L.shot(p,'Q123-FS-04','signup-screen');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,a[href]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,30)+':'+Math.round(r.width)+'x'+Math.round(r.height)}))));
// empty submit
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(800);await pass('FS05 empty create');await L.shot(p,'Q123-FS-05','signup-empty');
// short password
const em='qa-q123-new1@example.test';
await p.getByRole('textbox',{name:'Email address'}).fill(em);
for(const [pw,id] of [['abc','short'],['abcdefgh','letters only'],['12345678','digits only'],['Password1','common']]){await p.getByLabel('Password',{exact:true}).fill(pw);await p.getByLabel('Confirm password',{exact:true}).fill(pw);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(1500);await pass('FS06 '+id);}
await L.shot(p,'Q123-FS-06','pw-rules');
// mismatch
await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByLabel('Confirm password',{exact:true}).fill(PW+'x');await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(1500);await pass('FS07 mismatch');await L.shot(p,'Q123-FS-07','mismatch');
// existing email
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-exists@example.test');await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByLabel('Confirm password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Create account',exact:true}).click();
for(const ms of [600,3000,6000]){await p.waitForTimeout(ms);await pass('FS08 existing @'+ms);}await L.shot(p,'Q123-FS-08','existing-email');
console.log(JSON.stringify(w));await b.close()})();
