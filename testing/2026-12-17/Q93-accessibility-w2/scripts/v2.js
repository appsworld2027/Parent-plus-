const L=require('./lib');const fs=require('fs');
(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',6000);
const log=(...a)=>console.log(...a);
async function go(id,fn,wait=7000){try{await fn();await p.waitForTimeout(wait);const o=await L.audit(p,id);const mo=await L.mouseOnly(p);const t=(await L.dump(p)).text.replace(/\n+/g,' | ');log(L.sum(o));log('   small:',o.smallList.join(';'));log('   noname:',o.noname.join(';'),'chkMissing:',o.ariaCheckedMissing.join(';'),'mouseOnly:',mo.join(';'));log('   TEXT',t.slice(60,700));}catch(e){log(id,'ERR',e.message.slice(0,120))}}
const menu=async(it,sub)=>{await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);if(sub){await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(800);}await p.getByRole('button',{name:it,exact:true}).click();};
await go('v4p-assets',()=>menu('Made for you to share',1),12000);
await go('v4p-faq',()=>menu('Your answers for parents',1),9000);
await go('v4p-insights',()=>menu('How your page is doing',1),9000);
await go('v4p-pageeditor',()=>menu('My Class Page'),14000);
await go('coach-quickstart',()=>menu('Quick start'),6000);
await go('coach-studentprofile',async()=>{await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:'View profile for QA Q93 Meera'}).click()},6000);
await go('coach-feesinvoices',async()=>{await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(3000);},4000);
await b.close()})()
