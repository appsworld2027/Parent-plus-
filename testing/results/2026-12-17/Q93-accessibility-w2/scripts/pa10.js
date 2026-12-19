const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',9000);
await p.getByRole('button',{name:'Refresh family records'}).click().catch(()=>{});await p.waitForTimeout(5000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(0,1500));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
let o=await L.audit(p,'NF03-parent-home-connected');console.log(L.sum(o),o.smallList.join(';'));
for(const t of ['Parent Week','Parent Together','Parent Explore']){await p.getByRole('tab',{name:t}).click();await p.waitForTimeout(4000);const o=await L.audit(p,'NF03-parent-'+t.split(' ')[1].toLowerCase());console.log(L.sum(o));console.log('  small',o.smallList.join(';'),'| chk',o.ariaCheckedMissing.join(';'),'| mo',await L.mouseOnly(p));console.log('  TEXT',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(80,600));for(const v of o.ax.filter(v=>!/region|landmark|heading-one|label-content/.test(v.id)))console.log('  ',v.id,v.impact,v.nodes.slice(0,2).map(n=>n.slice(0,140)));}
await b.close()})()
