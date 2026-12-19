const L=require('./lib');const {row,shot,body,alerts}=L;
const base={persona:'Coach -> Parent -> Coach',phase:'Communication',surface:'V4+',plan_ref:'Cross-role: messages and announcements'};
(async()=>{const b=await L.launch();
const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');console.log('settle',await L.settle(p));
let qa,qb;const mk=async(em)=>{const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,em);await L.ready(q,'Send message');await L.settle(q);return q;};
const seg=async(q,a,n=600)=>{const t=await body(q);const k=t.indexOf(a);return k<0?'(absent)':t.slice(k,k+n)};
await row(base,'Q98-MSG-01','Parent A message sent earlier reaches the coach: Today > Needs you lists an unread message from Aarav Q98 family with the full text and a Reply action; a parent message from Meera family is listed separately; counts match the number of unread messages.','Coach Today > Needs you',async()=>{
 const t=await seg(p,'Needs you',900);const m=t.match(/(\d+) unread messages? from families/);
 const hasA=/Aarav will be 10 minutes late/.test(t),hasM=/Meera had a fever/.test(t);
 return {ok:hasA&&hasM&&m&&+m[1]===3,actual:`count="${m&&m[0]}" shows Aarav msg=${hasA} Meera msg=${hasM} :: ${t.slice(0,500)}`,reason:'Meera family sent 2 messages and Aarav family 1 (3 unread); coach list should show every unread or say how many are collapsed',evidence:await shot(p,'Q98-MSG-01','coach-needs-you')};});
await row(base,'Q98-MSG-02','Coach opens Reply for Meera family, sends a reply; coach sees confirmation and the reply appears in the thread; the unread count drops.','Coach > Reply to Meera Q98 family > type > send',async()=>{
 await p.getByRole('button',{name:/Reply to Meera Q98's family/}).click();await p.waitForTimeout(2500);const t0=await body(p);await shot(p,'Q98-MSG-02','reply-open');
 const ta=p.getByRole('textbox').last();await ta.fill('Sorry to hear, hope she feels better. Saturday 5 pm works for a catch-up. - Coach');
 const btn=p.getByRole('button',{name:/Send reply|Send message|Send/}).last();await btn.click();await p.waitForTimeout(4000);const t=await body(p);const a=await alerts(p);
 return {ok:/Saturday 5 pm works/.test(t)&&/sent|saved/i.test(t+a),actual:`open="${t0.slice(0,350)}" | after="${t.slice(0,450)}" alert="${a}"`,evidence:await shot(p,'Q98-MSG-02','reply-sent')};});
qb=await mk('qa-q98-parentb@example.test');
await row(base,'Q98-MSG-03','Parent B reloads and sees the coach reply under Messages with the coach name/academy and a readable timestamp; own earlier messages show as "You".','Parent B reload > Messages',async()=>{
 const t=await seg(qb,'Messages with',900);return {ok:/Saturday 5 pm works/.test(t),actual:t.slice(0,600),evidence:await shot(qb,'Q98-MSG-03','parentB-thread')};});
qa=await mk('qa-q98-parenta@example.test');
await row(base,'Q98-MSG-04','Message timestamps use the same plain date style as the rest of the parent app (for example Thu 17 Dec, 1:09 pm), not a machine format.','Read thread timestamp on Parent A',async()=>{
 const t=await seg(qa,'Messages with',500);const iso=/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(t);return {ok:!iso,actual:t.slice(0,300),reason:'timestamp shown as 2026-12-17 13:09 while the same screen shows Thu, 17 Dec elsewhere',evidence:await shot(qa,'Q98-MSG-04','ts')};});
// announcement
await row(base,'Q98-ANN-01','Coach posts a batch announcement; coach sees confirmation naming how many families it reached (2) and that Kabir (no connected parent) did not receive it; box clears.','Coach Today > Announce to a batch > type > Post',async()=>{
 await p.getByRole('button',{name:'Close'}).click().catch(()=>{});
 const before=await seg(p,'Announce to a batch',300);
 await p.getByLabel('Announcement message').fill('Holiday homework: finish worksheet 4 by Monday. Class on Friday is at 5 pm as usual.');
 await p.getByRole('button',{name:'Post announcement'}).click();await p.waitForTimeout(4500);const t=await body(p);const a=await alerts(p);
 return {ok:/posted|sent|shared/i.test(t+a)&&/2/.test((t+a)),actual:`before="${before.slice(0,200)}" after alert="${a}" ${ (await seg(p,'Announce to a batch',500)).slice(0,300)}`,evidence:await shot(p,'Q98-ANN-01','posted')};});
await qa.reload();await L.ready(qa,'Send message');await L.settle(qa);await qb.reload();await L.ready(qb,'Send message');await L.settle(qb);
await row(base,'Q98-ANN-02','Parent A and B both see the announcement text inside the app (an Announcements/Notice area on Home) with sender and date; nothing else leaks.','Parents reload Home',async()=>{
 const ta=await body(qa),tb=await body(qb);const ia=/finish worksheet 4/.test(ta),ib=/finish worksheet 4/.test(tb);
 return {ok:ia&&ib,actual:`A sees=${ia} B sees=${ib} ${(ta.match(/.{0,80}worksheet 4.{0,160}/)||[''])[0]}`,evidence:await shot(qa,'Q98-ANN-02','parentA')};});
console.log('done');await b.close();})();
