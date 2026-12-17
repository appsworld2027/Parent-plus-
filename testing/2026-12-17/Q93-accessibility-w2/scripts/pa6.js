const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',9000);
await p.getByRole('button',{name:'Connect a coach'}).click();await p.waitForTimeout(2000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(560,1300));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
const o=await L.audit(p,'NF03-parent-connect');console.log(L.sum(o),o.smallList.join(';'));for(const v of o.ax.filter(v=>!/region|landmark|heading-one/.test(v.id)))console.log(v.id,v.impact,v.nodes.slice(0,3).map(n=>n.slice(0,140)));
await b.close()})()
