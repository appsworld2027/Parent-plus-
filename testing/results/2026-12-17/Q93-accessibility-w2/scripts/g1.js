const L=require('./lib');(async()=>{for(const [w,h] of [[390,844],[1024,768]]){const {b,p}=await L.ctx(w,h);const t0=Date.now();
await p.goto(L.BASE+'/c/pune-art-corner',{waitUntil:'networkidle'});await p.waitForTimeout(6000);
const o=await L.audit(p,'NF03-public-'+w);console.log(L.sum(o));
const d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(0,900));console.log(d.ctl.join('\n'));console.log('small',o.smallList.join(';'),'noname',o.noname,'chk',o.ariaCheckedMissing,'mouseOnly',await L.mouseOnly(p));
for(const v of o.ax)console.log(v.id,v.impact,v.nodes.slice(0,3).map(n=>n.slice(0,150)));
console.log('title',o.title,'lang',o.lang,'h',o.h.join(' '));
await b.close();}})()
