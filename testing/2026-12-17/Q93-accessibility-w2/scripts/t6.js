const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text().slice(0,100))});
for(const it of ['Your personal style','Made for you to share','Your answers for parents','How your page is doing','Reminders']){
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(600);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1200);
await p.getByRole('button',{name:it,exact:true}).click();await p.waitForTimeout(3500);
const id='set-'+it.toLowerCase().replace(/[^a-z]+/g,'-');const o=await L.audit(p,id);console.log(L.sum(o));console.log('  small:',o.smallList.join(' ; '));console.log('  noname:',o.noname.join(' ; '));console.log('  chk:',o.ariaCheckedMissing.join(' ; '));
const d=await L.dump(p);console.log('  TEXT',d.text.replace(/\n+/g,' | ').slice(80,900));console.log('  ERR',errs.splice(0).join(';;'));}
await b.close()})()
