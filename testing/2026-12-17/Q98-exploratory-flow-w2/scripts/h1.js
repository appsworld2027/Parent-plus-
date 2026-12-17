const L=require('./lib');const {row,shot,body,alerts,goTab}=L;const base={persona:'Coach -> Parent',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees (J-HT-5 + parent fees)'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');await p.waitForTimeout(3000);
await goTab(p,'Fees');await p.waitForTimeout(3000);console.log('FEES0',(await body(p)).slice(0,500));
await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(4000);console.log('FEEPLAN',(await body(p)).slice(0,1200));await L.btns(p);await shot(p,'h1','feeplan');
await b.close();})();
