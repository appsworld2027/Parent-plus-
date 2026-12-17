const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.toSim(p);
const sim=async()=>{const t=await L.body(p);const i=t.indexOf('ILLUSTRATIVE');return t.slice(i,i+330);};
console.log('0',await sim());
await p.getByRole('button',{name:'More batches'}).click();await p.waitForTimeout(800);console.log('+batch',await sim());
await p.getByRole('button',{name:'More learners per batch'}).click();await p.waitForTimeout(800);console.log('+learner',await sim());
const fee=p.getByRole('textbox',{name:/Monthly fee per learner/});
for(const v of ['2000','0','-5','abc','99999999','1e5','1500.75','٢٠٠٠']){await fee.fill(v);await p.waitForTimeout(700);console.log('fee='+v,'=>',(await sim()).slice(0,260),'| fieldvalue:',await fee.inputValue());}
await fee.fill('2000');await p.waitForTimeout(500);
const bt=p.getByRole('textbox',{name:'Batches'});
for(const v of ['0','1','50','51','999','-1']){await bt.fill(v);await p.waitForTimeout(600);console.log('batches='+v,'=>',(await sim()).slice(0,200),'| field:',await bt.inputValue());}
await bt.fill('4');
const lb=p.getByRole('textbox',{name:'Learners per batch'});
for(const v of ['0','1','500','501','99999']){await lb.fill(v);await p.waitForTimeout(600);console.log('learners='+v,'=>',(await sim()).slice(0,200),'| field:',await lb.inputValue());}
await L.shot(p,'Q74-J5','sim-boundaries');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
