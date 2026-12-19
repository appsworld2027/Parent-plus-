const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
await p.getByText('Coach page for parents').waitFor({timeout:60000}).catch(()=>console.log('NOLOAD'));await p.waitForTimeout(1500);
const o=await L.audit(p,'v4p-pageeditor-loaded');console.log(L.sum(o));console.log('small',o.smallList.join(';'),'\nnoname',o.noname,'\nchk',o.ariaCheckedMissing,'\nmouseOnly',await L.mouseOnly(p));
for(const v of o.ax)console.log(v.id,v.nodes.slice(0,2).map(n=>n.slice(0,160)));
const d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(60,2200));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
await p.screenshot({path:L.EV+'pe-loaded-full.png',fullPage:true});
await b.close()})()
