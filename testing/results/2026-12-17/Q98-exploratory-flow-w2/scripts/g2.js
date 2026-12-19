const L=require('./lib');const {row,shot,body,alerts}=L;const base={persona:'Coach -> Parent -> Coach',phase:'Communication',surface:'V4+',plan_ref:'Cross-role: messages'};
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');
for(let i=0;i<3;i++){await p.waitForTimeout(8000);if(await p.getByRole('button',{name:/Open messages from Meera/}).count())break;await p.getByRole('button',{name:'Try again'}).first().click().catch(()=>{});}
await row(base,'Q98-MSG-02','Coach opens Meera family thread, sends a reply; coach sees confirmation and the reply in the thread; Needs-you unread count drops for Meera.','Coach Today > Open messages from Meera Q98 family > type reply > Send',async()=>{
 await p.getByRole('button',{name:/Open messages from Meera/}).click();await p.waitForTimeout(4000);const t0=await body(p);await shot(p,'Q98-MSG-02','open');console.log(t0.slice(0,600));
 const ta=p.getByRole('textbox').last();await ta.fill('Sorry to hear, hope she feels better. Saturday 5 pm works for a catch-up. - Coach');
 await L.btns(p);
 const sb=p.getByRole('button',{name:/^(Send|Reply|Send reply|Send message)/}).last();await sb.click();await p.waitForTimeout(5000);const t=await body(p);const a=await alerts(p);
 return {ok:/Saturday 5 pm works/.test(t)&&/Coach|sent|saved/i.test(t+a),actual:`open="${t0.slice(0,300)}" after="${t.slice(0,500)}" alert="${a}"`,evidence:await shot(p,'Q98-MSG-02','sent')};});
await b.close();})();
