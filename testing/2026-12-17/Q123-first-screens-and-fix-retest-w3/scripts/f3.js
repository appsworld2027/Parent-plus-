const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const em='qa-q123-coach1@example.test';
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();
await p.getByRole('textbox',{name:'Email address'}).fill(em);await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);
let t0=Date.now();await p.getByRole('button',{name:'Create account',exact:true}).click();
await p.waitForTimeout(700);console.log('busy:',(await L.body(p)).slice(0,300));await L.shot(p,'Q123-FS-09','signup-busy');
await p.getByLabel('Your name',{exact:true}).waitFor({timeout:60000}).catch(e=>console.log('no name field'));console.log('onboarding after ms',Date.now()-t0);
await p.waitForTimeout(1500);console.log('ONB:',await L.body(p));await L.shot(p,'Q123-FS-10','onboarding');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,select,textarea,[role=radio],[role=checkbox]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,28)+':'+Math.round(r.width)+'x'+Math.round(r.height)}))));
// submit empty
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(1200);console.log('ONB-empty:',(await L.body(p)).slice(0,600));await L.shot(p,'Q123-FS-11','onboarding-empty');
await p.getByLabel('Your name',{exact:true}).fill('Q123 Coach One');await p.getByLabel('Academy name').first().fill('Q123 Art Studio');
t0=Date.now();await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(600);console.log('busy2:',(await L.body(p)).slice(0,300));
await p.getByRole('tab',{name:/Today/}).waitFor({timeout:60000}).catch(()=>console.log('no Today tab'));console.log('today after ms',Date.now()-t0);await p.waitForTimeout(3000);
console.log('TODAY:',await L.body(p));await L.shot(p,'Q123-FS-12','first-today');
console.log(JSON.stringify(w));await b.close()})();
