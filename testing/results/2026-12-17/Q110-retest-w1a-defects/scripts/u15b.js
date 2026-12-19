const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q110-newcoach@example.test');await p.waitForTimeout(3000);
await p.getByLabel('Your name',{exact:true}).fill('Rina Test');
// press Create my workspace without choosing subject first (validation)
await p.getByLabel('Academy name').first().fill('Rina Fictional Classes');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(3000);
const al=(await p.getByRole('alert').allInnerTexts()).join(' / ');console.log('NO-SUBJECT ALERT:',al||'(none)');const tx=await full(p);console.log(tx.slice(0,300));await L.shot(p,'Q110-u15','no-subject');
await p.getByRole('radio',{name:'F'}).first().click().catch(()=>p.getByText('F',{exact:true}).first().click());await p.getByText('Drawing',{exact:true}).first().click();await p.waitForTimeout(800);console.log('filled');
const t0=Date.now();await p.getByRole('button',{name:'Create my workspace'}).click();
let ok=false;for(let i=0;i<40;i++){await p.waitForTimeout(2000);if(await p.getByRole('tab',{name:/Today/}).count()){ok=true;break;}}
console.log('to Today ms',Date.now()-t0,ok);await p.waitForTimeout(4000);const t=await full(p);console.log('FIRST TODAY',t.slice(0,1200));await L.shot(p,'Q110-u15','first-today');await L.btns(p);console.log(JSON.stringify(w));await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));
