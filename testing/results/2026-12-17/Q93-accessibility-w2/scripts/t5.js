const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',9000);
let o=await L.audit(p,'v4p-today-loaded');console.log(L.sum(o));console.log(o.smallList.join(' ; '),'\nNONAME',o.noname,'\nH',o.h.join(' '));
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(700);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(2000);
const d=await L.dump(p);console.log(d.ctl.filter(x=>/BUTTON|INPUT|A\|/.test(x)).join('\n'));
await b.close()})()
