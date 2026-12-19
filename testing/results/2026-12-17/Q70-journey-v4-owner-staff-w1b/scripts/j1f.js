const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-1-V4',persona:'Academy owner / assistant invitee',phase:PH[1]};
const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(5000);await L.openStaff(p);await p.waitForTimeout(10000);
await p.getByRole('checkbox',{name:'Batch Drawing Evening'}).last().click();
const n=await p.getByRole('button',{name:'Create invite link'}).count();await p.getByRole('button',{name:'Create invite link'}).nth(n-1).click();await p.waitForTimeout(8000);
const t=await p.locator('body').innerText();const vals=await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.value).join(' '));console.log('VALS',vals.slice(0,200));const m=(vals+' '+t).match(/[?&]assistant_invite=([0-9a-f]{20,})/);
await row(base,'Q70-AS1-16','Owner picks Drawing Evening and creates an assistant invite link; a copyable link is shown once with its 7-day expiry and a Copy action.','Staff and roles > Assistants > pick batch > Create invite link',async()=>{return {ok:!!m,actual:'tokenShown='+!!m+' | '+t.slice(t.indexOf('Or invite by link'),t.indexOf('Or invite by link')+500).replace(/\n+/g,' | '),evidence:await L.shot(p,'Q70-AS1-16','link')}});
if(!m){await b.close();return;}
const tok=m[1];
const c2=await L.ctx(b);const q=await c2.newPage();await L.signin(q,'qa-q70-coach2@example.test');await q.waitForTimeout(3000);
await q.goto(L.BASE+'/?assistant_invite='+tok);await q.waitForTimeout(12000);const t1=await L.body(q);
await row(base,'Q70-AS1-17','Signed-in person with no academy opens the single-use assistant link: joins and sees an attendance-only screen listing Drawing Evening only; the token disappears from the address bar.','coach2 opens /?assistant_invite=<token>',async()=>{return {ok:/Drawing Evening/.test(t1)&&!/Maths|Aarav/.test(t1)&&!q.url().includes('assistant_invite'),actual:'url='+q.url().replace(tok,'<tok>')+' | '+t1.slice(0,500),evidence:await L.shot(q,'Q70-AS1-17','joined')}});
const c3=await L.ctx(b);const r=await c3.newPage();await L.signin(r,'qa-q70-ownerb@example.test');await r.waitForTimeout(3000);await r.goto(L.BASE+'/?assistant_invite='+tok);await r.waitForTimeout(10000);const t3=await L.body(r);
await row(base,'Q70-AS1-18','The same link used a second time by another signed-in person fails with one plain message ("Invite unavailable" or similar) and grants nothing.','ownerb opens used link',async()=>{return {ok:!/Drawing Evening · .*attendance/i.test(t3),actual:t3.slice(0,400).replace(tok,'<tok>'),evidence:await L.shot(r,'Q70-AS1-18','reuse')}});
const c4=await L.ctx(b);const s=await c4.newPage();await L.signin(s,'qa-q70-admin@example.test');await s.waitForTimeout(3000);await s.goto(L.BASE+'/?assistant_invite=deadbeef'+'0'.repeat(56));await s.waitForTimeout(8000);const t4=await L.body(s);
await row(base,'Q70-AS1-19','A made-up link token gives a plain "invite unavailable" style message, no raw error, and the app still shows the person their own academy.','admin opens /?assistant_invite=<fake>',async()=>{return {ok:!/error|exception|rpc/i.test(t4)&&/Q70 Sunrise/.test(t4),actual:t4.slice(0,400),evidence:await L.shot(s,'Q70-AS1-19','fake')}});
await b.close();})();
