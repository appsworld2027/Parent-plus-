const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.toSim(p);
const sec=async(a,z,n=400)=>{const t=await L.body(p);const i=t.indexOf(a);return t.slice(i,i+n);};
const log=[];p.on('response',r=>{const u=r.url();if(u.includes('/rest/v1/')&&r.request().method()!=='GET')log.push(r.request().method()+' '+u.split('/rest/v1/')[1].slice(0,40)+' '+r.status())});
// compare fees
const f=[1,2,3].map(i=>p.getByRole('textbox',{name:'Fee option '+i}));
await f[0].fill('1200');await f[1].fill('1800');await f[2].fill('2500');await p.waitForTimeout(800);console.log('COMPARE',await sec('Compare fees',0,380));
// save empty name
const nm=p.getByRole('textbox',{name:'Scenario name'});const save=p.getByRole('button',{name:'Save this scenario'});
await nm.fill('');await save.click();await p.waitForTimeout(2500);console.log('EMPTY',await sec('Saved scenarios',0,300),'| alerts:',await L.alerts(p));
// valid name, double tap
await nm.fill('QA Q74 Fee 1800 plus one batch');
await p.getByRole('button',{name:'More batches'}).click();
await Promise.all([save.click(),save.click({force:true,noWaitAfter:true})]).catch(e=>console.log('dbl err',e.message.slice(0,80)));await p.waitForTimeout(6000);
console.log('AFTERSAVE',await sec('Saved scenarios',0,700),'| alerts:',await L.alerts(p));
// long name + special chars
await nm.fill('<b>x</b> '+'ालंबा'.repeat(40)+' "quote" & \u200b');await save.click();await p.waitForTimeout(5000);
console.log('LONG',await sec('Saved scenarios',0,900),'| alerts:',await L.alerts(p));
await L.shot(p,'Q74-J5','sim-saved');console.log(log.join(' ; '));
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
