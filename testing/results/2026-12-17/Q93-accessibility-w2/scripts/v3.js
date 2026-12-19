const L=require('./lib');
(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',6000);
const log=(...a)=>console.log(...a);
async function go(id,fn,wait=7000){try{await fn();await p.waitForTimeout(wait);const o=await L.audit(p,id);const mo=await L.mouseOnly(p);const d=await L.dump(p);log(L.sum(o));log('   small:',o.smallList.join(';'));log('   noname:',o.noname.join(';'),'chk:',o.ariaCheckedMissing.join(';'),'mo:',mo.join(';'));for(const v of o.ax.filter(v=>!/region|landmark|heading-one/.test(v.id)))log('   AX',v.id,v.impact,v.nodes.slice(0,3).map(n=>n.slice(0,130)));log('   TEXT',d.text.replace(/\n+/g,' | ').slice(60,800));log('   CTL',d.ctl.filter(x=>!/tab\||Dismiss|Go back|Menu|🔔/.test(x)).slice(0,30).join(' ;; '));}catch(e){log(id,'ERR',e.message.slice(0,120))}}
const menu=async(it,sub)=>{await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);if(sub){await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(800);}await p.getByRole('button',{name:it,exact:true}).click();};
await go('v4p-assets2',()=>menu('Made for you to share',1),15000);
await go('v4p-insights2',()=>menu('How your page is doing',1),9000);
await go('v4p-faq-edit',async()=>{await menu('Your answers for parents',1);},9000);
await go('v4p-feedback-studio',async()=>{await p.getByRole('tab',{name:'Today'}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:'Write feedback for parents'}).click({timeout:30000});},12000);
await go('coach-post-tab',async()=>{await p.getByRole('tab',{name:'Post'}).click();},6000);
await go('coach-fees-create',async()=>{await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:'Create monthly invoices'}).click();},6000);
await b.close()})()
