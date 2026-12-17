const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,844);
await p.goto(L.BASE+'/c/chitrakala-q95',{waitUntil:'domcontentloaded'});await p.waitForTimeout(7000);
const ask=async(q)=>{await p.getByLabel('Your question').fill(q);await p.getByRole('button',{name:'Ask',exact:true}).click();await p.waitForTimeout(3500);const t=await L.txt(p,4000);const i=t.indexOf('Ask\n');return t.slice(i,i+400).replace(/\n/g,' | ');};
for(const q of ['फीस कितनी है?','कक्षा कब होती है','What are the fees?','how much does it cost','Is there parking?','क्या आप ऑनलाइन पढ़ाते हैं']){console.log('Q:',q,'=>',await ask(q));}
await L.shot(p,'guest-faq',true);
await p.getByRole('button',{name:'Ask for a trial'}).first().click();await p.waitForTimeout(2500);
console.log((await L.txt(p,4500)).replace(/\n/g,' | '));console.log(await p.evaluate(()=>[...document.querySelectorAll('input,textarea,select')].map(e=>(e.getAttribute('aria-label')||e.placeholder||e.name)+'|'+e.type)));await L.shot(p,'guest-enquiry',true);
await b.close()})()
