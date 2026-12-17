const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',7000);
await p.getByRole('button',{name:'Add a child'}).click();await p.waitForTimeout(2000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(0,700));console.log(d.ctl.join('\n'));
const o=await L.audit(p,'NF03-parent-addchild');console.log(L.sum(o),'\n small',o.smallList.join(';'),'\n chk',o.ariaCheckedMissing);for(const v of o.ax)console.log(v.id,v.impact,v.nodes.slice(0,3).map(n=>n.slice(0,140)));
console.log('mo',await L.mouseOnly(p));
await b.close()})()
