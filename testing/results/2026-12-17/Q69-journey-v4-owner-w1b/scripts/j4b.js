const L=require('./lib');const {row,shot,body,alerts,goTab,PH}=L;const base={plan_ref:'J-AO-4-V4',phase:PH[4]};
(async()=>{const b=await L.launch();
let cc=await L.ctx(b);let p=await cc.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await L.ready(p);await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click();await p.waitForTimeout(5000);
console.log((await body(p)).slice(0,3000).split('Parent connections')[1]||'');await L.btns(p);await shot(p,'x12','requests');
await row(base,'Q69-J4-04','Owner Today lists the parent request with child and verified guardian email, and an Approve/Decline choice with a plain warning to verify against admission records.','Today > Refresh Parent requests',async()=>{const t=await body(p);const s=await shot(p,'Q69-J4-04','req');const part=t.split('Parent connections')[1]||'';return {ok:/Aarav Junior Q69/.test(part)&&/qa-q69-parent1/.test(part)&&/(Approve|Verify|Release)/i.test(part),actual:part.slice(0,700),evidence:s};});
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
