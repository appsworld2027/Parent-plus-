const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,900);await L.login(p,'qa-q93-coach@example.test',9000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(4000);
const t=(await L.dump(p)).text.replace(/\n+/g,' | ');const i=t.indexOf('Parent connections');console.log(t.slice(i,i+400));
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3500);await p.getByRole('button',{name:'View profile for QA Q93 Meera'}).click();await p.waitForTimeout(4000);
const t2=(await L.dump(p)).text.replace(/\n+/g,' | ');const j=t2.indexOf('Parent connection');console.log(t2.slice(j,j+350));
await b.close();
const b2=await L.ctx();await L.plogin(b2.p,'qa-q93-parent@example.test',9000);const t3=(await L.dump(b2.p)).text.replace(/\n+/g,' | ');console.log('PARENT:',t3.slice(60,520));await b2.b.close()})()
