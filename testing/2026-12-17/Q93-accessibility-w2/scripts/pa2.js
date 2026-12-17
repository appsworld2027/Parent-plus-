const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',9000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(0,500));
if(/Your parent name/.test(d.text)){await p.getByLabel('Your parent name').fill('QA Q93 Parent');await p.getByLabel('Family name').fill('Q93 family');await p.getByRole('button',{name:'Create my family workspace'}).click();await p.waitForTimeout(8000);d=await L.dump(p);console.log('AFTER SETUP',d.text.replace(/\n+/g,' | ').slice(0,700));}
console.log(d.ctl.join('\n'));
const o=await L.audit(p,'NF03-parent-home');console.log(L.sum(o),'\n small',o.smallList.join(';'),'\n noname',o.noname,'chk',o.ariaCheckedMissing,'mo',await L.mouseOnly(p));for(const v of o.ax)console.log(v.id,v.impact,v.nodes.slice(0,3).map(n=>n.slice(0,140)));
await b.close()})()
