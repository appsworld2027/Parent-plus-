const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
const items=['Families','Workshops','All coach journeys','My Teaching Path','Child cards','My Class Page','Waitlist and seats','My Week','Packs, terms, camps','Quick start','Reports','Messages and announcements','Updates','Trials','Batches','Profile','Staff and roles','Support and safety','Settings and account','Activity history'];
const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text().slice(0,100))});
for(const it of items){try{await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(700);
await p.getByRole('button',{name:it,exact:true}).click();await p.waitForTimeout(2200);
const id='menu-'+it.toLowerCase().replace(/[^a-z]+/g,'-');const o=await L.audit(p,id);const t=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | ').slice(60,420));console.log(L.sum(o));console.log('   TEXT:',t);console.log('   ERRS',errs.splice(0).join(' ;; '));}catch(e){console.log(it,'ERR',e.message.slice(0,100))}}
await b.close()})()
