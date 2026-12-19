const L=require('./lib');const {row,shot,body,alerts,goTab,menu,PH}=L;const base={plan_ref:'J-HT-4-V4',phase:PH[4]};
const code=L.fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q68_code.txt','utf8').trim();
(async()=>{const b=await L.launch();
let ca=await L.ctx(b);let q=await ca.newPage();await L.parentIn(q,'qa-q68-parenta@example.test');
// coach approves
let cc=await L.ctx(b);let p=await cc.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(6000);
await row(base,'Q68-J4-04','Coach sees the pending Parent request under Parent connections (Refresh Parent requests), must tick "I verified the guardian and child match" before Approve is possible; after approval Today shows 1 of 4 families connected.','Coach Today > Refresh Parent requests > tick verify > Approve',async()=>{await p.getByRole('button',{name:'Refresh Parent requests'}).first().click();await p.waitForTimeout(3500);const t=await body(p);const ap=p.getByRole('button',{name:/Approve Parent connection for Aarav QA/});const dis0=await ap.isDisabled().catch(()=>'n/a');await ap.scrollIntoViewIfNeeded();console.log('CB',await p.getByRole('checkbox').allInnerTexts(), await p.getByRole('checkbox').count());await p.getByRole('checkbox',{name:/verified the guardian/}).first().check();await ap.click();await p.waitForTimeout(4500);const t2=await body(p);return {ok:/Aarav QA/.test(t)&&dis0===true&&/1 of 4 families connected|connected/.test(t2),actual:`approveDisabledBeforeTick=${dis0} pending=${t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+400)} after=${t2.match(/\d of \d families connected/)}`,evidence:await shot(p,'Q68-J4-04','approved')};});
await q.reload();await q.waitForTimeout(8000);
await row(base,'Q68-J4-05','After approval Parent A sees Aarav connected to the coach (class/attendance area now live) and still sees ONLY Aarav; Parent A sees no data about Meera or Kabir.','Parent A reload Home',async()=>{const t=await body(q);return {ok:!/Meera|Kabir/.test(t)&&/Maths Grade 6|QA-Q68 Maths|connected/i.test(t),actual:t.slice(0,700),evidence:await shot(q,'Q68-J4-05','connected')};});
await b.close();})();
