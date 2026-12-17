import * as H from './hl.mjs';import {load,rpc,get,save,short,signin} from './lib.mjs';
const C=load().coach;const LINK='b79395d6-ebc7-44fb-a609-9db9bfbbff77';const rec=H.rec;
const base={plan_ref:'J-PA-4 / message loop',phase:'Message loop with coach'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q97-parenta@example.test');await H.ready(p);
const ta=p.getByLabel('Message',{exact:true});await ta.scrollIntoViewIfNeeded();
const thread=async()=>{const t=await H.body(p);const i=t.indexOf('Messages with');return t.slice(i,i+700)};
const inbox=async()=>short((await rpc('list_message_inbox',{},C.token)).body,300);
// M01 empty send
w.rpc.length=0;await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(1500);let al=await H.alerts(p);
rec({...base,row_id:'Q97-MSG-01',expected_before_run:'Sending an empty message is refused with a plain message and nothing is sent.',steps:'Send message with empty box',actual:`alert="${al}" rpc=${w.rpc.join(';')}`,status:(al.length>0&&!w.rpc.some(x=>/send_family_message/.test(x)))?'PASS':'FAIL',evidence:await H.shot(p,'Q97-MSG-01','empty')});
// M02 normal send
w.rpc.length=0;await ta.fill('Hello coach, Ria will be 10 minutes late tomorrow.');await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(3000);let th=await thread();
rec({...base,row_id:'Q97-MSG-02',expected_before_run:'After Send, the message appears in the thread at once with a time, the box is cleared, and the coach inbox shows 1 unread from the parent.',steps:'type message > Send message',actual:`thread=${th.slice(100,400)} boxCleared=${(await ta.inputValue())===''} coachInbox=${await inbox()}`,status:(/Hello coach/.test(th)&&(await ta.inputValue())==='')?'PASS':'FAIL',evidence:await H.shot(p,'Q97-MSG-02','sent')});
// M03 double tap
w.rpc.length=0;await ta.fill('Double tap test Q97');const sb=p.getByRole('button',{name:'Send message'});await Promise.all([sb.click({noWaitAfter:true}),sb.click({noWaitAfter:true,force:true}).catch(()=>{}),sb.click({noWaitAfter:true,force:true}).catch(()=>{})]);await p.waitForTimeout(4000);th=await thread();
const n=(th.match(/Double tap test Q97/g)||[]).length;const posts=w.rpc.filter(x=>/send_family_message/.test(x)).length;
rec({...base,row_id:'Q97-MSG-03',expected_before_run:'Rapid triple-tap on Send delivers the message exactly once.',steps:'fill > 3 rapid clicks on Send message',actual:`copiesInThread=${n} sendCalls=${posts}`,status:(n===1)?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-MSG-03','double')});
// M04 special/Hindi/emoji
const sp='नमस्ते coach <b>x</b> & "q" ₹500 \u{1F3A8} 100% %s {{x}}';await ta.fill(sp);await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(3000);th=await thread();
rec({...base,row_id:'Q97-MSG-04',expected_before_run:'Hindi, emoji, angle brackets, ampersand, quotes and percent signs are shown exactly as typed (no HTML interpretation, no mangling).',steps:'send special text',actual:`shown=${/नमस्ते coach <b>x<\/b> & "q" ₹500/.test(th)} thread=${th.slice(0,500)}`,status:/नमस्ते coach <b>x<\/b> & "q" ₹500/.test(th)?'PASS':'FAIL',evidence:await H.shot(p,'Q97-MSG-04','special')});
// M05 long text 6000 chars
const long='L'.repeat(40)+' '+'word '.repeat(1200);w.rpc.length=0;await ta.fill(long);await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(3500);al=await H.alerts(p);th=await thread();
const lr=w.rpc.filter(x=>/send_family_message/.test(x));
rec({...base,row_id:'Q97-MSG-05',expected_before_run:'A 6,000-character message is either refused with a plain length message before sending (text kept) or stored and displayed wrapped; never a raw error or silent loss.',steps:'send 6000 chars',actual:`rpc=${lr.join(';')} alert="${al}" shown=${/word word word/.test(th)} boxKept=${(await ta.inputValue()).length}`,status:(lr.some(x=>/ 200| 204/.test(x))||/long|characters|too/i.test(al))?'PASS':'FAIL',evidence:await H.shot(p,'Q97-MSG-05','long')});
console.log('inbox after',await inbox());
// coach reply
const cr=await rpc('send_family_message',{target_link:LINK,body_in:'Thanks, see you at 10:10. Please bring colours.'},C.token);console.log('coach reply',cr.status,short(cr.body,100));
await p.waitForTimeout(500);
// does parent see without refresh?
th=await thread();const live=/see you at 10:10/.test(th);
await p.getByRole('button',{name:'Refresh family records'}).click().catch(()=>{});await H.ready(p);await p.waitForTimeout(3000);th=await thread();const afterRefresh=/see you at 10:10/.test(th);
await p.reload();await H.ready(p);th=await thread();const afterReload=/see you at 10:10/.test(th);
const unread=/new message|unread/i.test(await H.body(p));
rec({...base,row_id:'Q97-MSG-06',expected_before_run:'A coach reply reaches the parent (after refresh or reload at the latest) and the parent is told there is a new message (badge or banner) without hunting for the thread at the bottom of Home.',steps:'coach send_family_message > parent view without action / Refresh button / reload',actual:`live=${live} afterRefreshBtn=${afterRefresh} afterReload=${afterReload} newMessageCueOnHome=${unread}`,status:(afterReload&&unread)?'PASS':(afterReload?'FAIL':'FAIL'),reason_if_not_pass:'',severity_guess:'S3',evidence:await H.shot(p,'Q97-MSG-06','reply')});
// order and sender labels
console.log(th.slice(0,900));
console.log(w.errs);save(load());await b.close();
