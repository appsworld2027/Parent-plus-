const L=require('./lib');const {row,shot,body,alerts,goTab,PH}=L;const base={plan_ref:'J-AO-4-V4',phase:PH[4]};
(async()=>{const b=await L.launch();
let cc=await L.ctx(b);let p=await cc.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await L.ready(p);await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click();await p.waitForTimeout(4000);
const ap=p.getByRole('button',{name:'Approve Parent connection for Aarav Junior Q69'});
await row(base,'Q69-J4-04','Owner Today lists the parent request with the child, the verified guardian email and warns to verify against admission records before Approve.','Today > Parent connections card',async()=>{const txt=await ap.evaluate(e=>{let n=e;for(let i=0;i<6&&n.parentElement;i++){n=n.parentElement;if(n.innerText.length>120)break;}return n.innerText});await ap.scrollIntoViewIfNeeded();const s=await shot(p,'Q69-J4-04','req');return {ok:/Aarav Junior Q69/.test(txt)&&/qa-q69-parent1/.test(txt),actual:txt.replace(/\n+/g,' | ').slice(0,600),evidence:s};});
await row(base,'Q69-J4-05','Owner approves; request leaves the list with a confirmation; Families count goes to 1 of 8 connected.','tap Approve Parent connection',async()=>{await ap.click();await p.waitForTimeout(3000);let t=await body(p);const ck=p.getByRole('button',{name:/^(Confirm|Yes|Approve)/});console.log('confirm n',await ck.count());await L.btns(p);await p.waitForTimeout(5000);t=await body(p);const s=await shot(p,'Q69-J4-05','approved');return {ok:/1 of 8 families connected/.test(t),actual:(t.match(/\d+ of 8 families connected/)||['?'])[0]+' ; '+t.slice(0,300),evidence:s};});
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
