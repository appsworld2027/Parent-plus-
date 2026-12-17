const L=require('./lib');const F=require('./flow');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
console.log('toStep3',await F.toStep3(p));
await p.getByRole('button',{name:'Finish'}).click();await p.waitForTimeout(1000);
console.log('FINISH-EMPTY',await L.alerts(p),(await L.body(p)).slice(-200));await L.shot(p,'s6','finish-empty');
await p.getByText('Add a class',{exact:true}).click();await p.waitForTimeout(1200);
console.log('ADDCLASS',await L.body(p));await L.shot(p,'s6','addclass');await L.btns(p);
console.log(JSON.stringify(w));await b.close();})();
