const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(15000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(60,900));console.log(d.ctl.filter(x=>!/tab\||Go back|Menu|🔔/.test(x)).join('\n'));
const o=await L.audit(p,'coach-feeplan');console.log(L.sum(o),o.smallList.join(';'));for(const v of o.ax.filter(v=>!/region|landmark|heading-one/.test(v.id)))console.log('AX',v.id,v.impact,v.nodes.slice(0,2).map(x=>x.slice(0,130)));
await b.close()})()
