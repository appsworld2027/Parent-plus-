/* coverage map: every requirement in the document */
const COV=[
['Login','1.1-F1|Sign up|signup|S;1.1-F2|Sign in|welcome|S;1.1-F3|Password recovery|forgot;1.1-F4|Create academy|academy;1.1-F5|Email verification and resend|checkmail|S;1.1-F6|Session, entry, restore|noconnect|S;1.1-F7|Sign out|settings;1.1-F8|Change password|changepw;1.1-F9|Account isolation|settings|N'],
['C1 Onboarding and verification','1.2-F1|Provider profile|profile;1.2-F2|Verification|profile|S;1.3-F1|Listing setup|listing;1.3-F2|Preview and publish|listing'],
['C2 Staff and roles','2.1-F1|Memberships and switching|staff|N;2.1-F2|Actor record|staff|S;2.2-F1|Invite staff|sinvite;2.2-F2|Roles and assignment|member:1|S;2.3-F1|Remove staff|member:1|S;2.3-F2|Owner handover|member:1;2.3-F3|Suspend provider|member:1|S'],
['C3 Classes and roster','3.1-F1|Create and edit batch|batchedit:new;3.1-F2|Archive and restore batch|batch:b1|S;3.2-F1|Add and edit student|stuedit:new|S;3.2-F2|Batches and search|students|S;3.2-F3|Import from photo|import|S;3.2-F4|Leave one batch|student:s0;3.2-F5|Enrolment states|student:s0|S;3.2-F6|Archive and restore student|student:s0'],
['C4 Today dashboard','4.1-F1|Today’s classes|today|S;4.2-F1|Needs you: feedback|stale;4.2-F2|Needs you: overdue fees|today;4.2-F3|Other queues|today|S;4.3-F1|Metrics|metric:fees|S'],
['C5 Scheduling','5.1-F1|One dated class|classadd|S;5.1-F2|Repeating schedule|repeat|S;5.1-F3|Holidays and exceptions|holidays;5.2-F1|Cancel and restore|class:c2;5.2-F2|Reschedule|resched:c4;5.2-F3|Notify and parent calendar|class:c4|S;5.3-F1|Make-up class|makeups|S'],
['C6 Trials','6.1-F1|Trial queue|trials|S;6.2-F1|Accept or decline|trial:t1;6.2-F2|Propose another time|trial:t2|S;6.2-F3|Expiry and cancellation|trial:t1|S;6.3-F1|Convert to enrolment|trial:t1'],
['C7 Attendance','7.1-F1|Open class roster|attend:c2;7.1-F2|Mark and save|attend:c2;7.1-F3|Draft and resume|attend:c2|S;7.1-F4|Who and when|attend:c2|S;7.2-F1|Correct a saved mark|attview:c0;7.2-F2|View history|attview:c0;7.2-F3|Parent timeline, notices, export|parent:s0|S'],
['C8 Feedback and updates','8.1-F1|Write, draft, record, revise|post|S;8.1-F2|Skills, milestones, home, templates|post;8.1-F3|Publish states|updates|S;8.2-F1|Review audience and share|post|S;8.2-F2|Connect a parent|student:s2|S;8.2-F3|WhatsApp hand-off|update:u1;8.3-F1|Media consent|student:s0|S;8.3-F2|Upload and attach|post|S'],
['C9 Messaging','9.1-F1|Conversation|thread:m1|S;9.1-F2|Block, report, retention|thread:m1|S;9.2-F1|Announcement|announce;9.2-F2|Delivery report and retry|announce|S;9.3-F1|Templates and follow-ups|followups|S'],
['C10 Fees and billing','10.1-F1|Fee plan|plan|S;10.2-F1|Monthly invoice and balances|fees|S;10.2-F2|Manual receipt|inv:i1|S;10.2-F3|Reverse and void|inv:i0;10.2-F4|Disputes, credits, receipts|inv:i1|S;10.3-F1|Payment matching (parked)|matching|N'],
['C11 Insights, settings, safety','11.1-F1|Reports|reports|S;11.1-F2|Report export|reports|S;11.2-F1|Profile and preferences|settings|S;11.2-F2|Data export, deletion, closure|settings|S;11.2-F3|Problem report|problem|S;11.3-F1|Support and safety cases|support|S;11.3-F2|Moderation|case:CASE-104|S']];
const PUBLIC=['welcome','signup','checkmail','forgot','recoversent','newpw','noconnect','academy'];
const MANAGE=['batchedit','stuedit','import','approvals','classadd','repeat','holidays','resched','fees','inv','reverse','invnew','plan','matching','trials','trial','trialnew','convert','profile','listing','staff','sinvite','member','messages','thread','announce','followups','classpage','visitor','waitlist','myweek','venues','unwell','feetypes','remind','infosheet','quick','quickdone'];
const TABOF={today:'today',schedule:'schedule',class:'schedule',attend:'schedule',attview:'schedule',post:'post',students:'students',student:'students',fees:'fees',inv:'fees'};
function draw(){
 const pub=PUBLIC.includes(S.view);let body;
 if(!pub&&!S.session)body=V.welcome();
 else if(S.role==='Coach'&&(MANAGE.includes(S.view)||!allowed()))body=h('Not available')+note('Your role cannot open this. A coach sees only assigned batches.');
 else if(S.role!=='Owner'&&['profile','listing','staff','sinvite','member','activity'].includes(S.view))body=h('Not available')+note('Only the owner can open this in the sample.');
 else body=V[S.view]();
 const locked=pub||!S.session;
 const foc=document.activeElement,key=foc?.dataset?.a?[foc.dataset.a,foc.dataset.x]:null,fid=foc?.id;
 $('#top').hidden=locked;$('#nav').hidden=locked;
 const n=locked?0:queues().length;
 $('#top').innerHTML=`${S.stack.length&&!locked?b('‹','back','','ib','aria-label="Back"'):''}<div class="who"><b>Coach Plus</b><span>${esc(S.academy)} · ${S.role}</span></div>${b('🔔'+(n?`<em>${n}</em>`:''),'tab','today','ib',`aria-label="${n} items need you"`)}${b('🧭','tmap','','ib','aria-label="All coach journeys"')}${b('☰','go','more|','ib','aria-label="Menu"')}`;
 $('#nav').innerHTML=[['today','⌂','Today'],['schedule','▦','Schedule'],['post','+','Post'],['students','☺','Students'],...(S.role==='Coach'?[]:[['fees','₹','Fees']])].map(([v,i,t])=>`<button type="button" class="${v==='post'?'post':''}" data-a="tab" data-x="${v}" aria-current="${TABOF[S.view]===v}"><i aria-hidden="true">${i}</i>${t}</button>`).join('');
 const off=S.off&&!locked?note('You are offline. Saved data may be out of date. Changes are refused or kept as drafts.','r'):'';
 $('#main').innerHTML=(S.flash?`<div class="note ${S.flash[1]}" role="status">${S.flash[0]}</div>`:'')+off+body;
 if(S.scroll||S.flash)$('#main').scrollTop=0;S.scroll=false;
 if(fid)document.getElementById(fid)?.focus({preventScroll:true});else if(key)[...document.querySelectorAll('#phone [data-a]')].find(e=>e.dataset.a===key[0]&&e.dataset.x===key[1])?.focus({preventScroll:true});
 $('#rev').innerHTML=[['Submitted','Under review'],['Under review','Approved'],['Under review','Rejected'],['Approved','Expired'],['Approved','Suspended'],['Suspended','Approved']].filter(x=>x[0]===S.profile.status).map(x=>b('Reviewer: '+x[1],'vstat',x[1])).join('')||'<span class="m">Submit the provider profile to see reviewer actions.</span>';
 drawTour();
 const on=$('#main .sc [aria-pressed=true]');if(on)on.parentElement.scrollLeft=on.offsetLeft-on.parentElement.offsetLeft-90;
 $('#off').checked=S.off;$('#role').value=S.role;
}
/* a coach may only open records in assigned batches */
function allowed(){const v=S.view,a=S.arg||'';if(['wrap','sharekit'].includes(v))return mine(cls(a||'c2').b);if(['path','talk','pathparent','safety'].includes(v))return mine(a||'b1');if(['scard','card'].includes(v))return stu(a||'s0').batches.some(e=>mine(e.b));if(['class','attend','attview'].includes(v))return mine(cls(a).b);if(v==='correct')return mine(cls(a.split(':')[0]).b);if(v==='batch')return mine(a);if(['student','parent','addbatch','leave','transfer'].includes(v))return stu(a.split(':')[0]).batches.some(e=>mine(e.b));if(['update','wa'].includes(v)){const u=S.updates.find(u=>u.id===a.split(':')[0]);return mine(u.pb||stu(u.to[0]).batches[0].b)}if(v==='post'&&a.startsWith('edit:')){const u=S.updates.find(u=>u.id===a.slice(5));return mine(u.pb||stu(u.to[0]).batches[0].b)}if(v==='post'&&a.startsWith('cls:'))return mine(cls(a.slice(4)).b);if(v==='post'&&a)return stu(a).batches.some(e=>mine(e.b));return true}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-a]');
 if(t&&!t.disabled&&(t.closest('#phone')||t.closest('#rev'))&&t.tagName!=='INPUT'||(t&&t.tagName==='INPUT'&&t.type==='checkbox')){S.flash=null;const a=t.dataset.a;if(a!=='ask'&&!(a==='signout'&&S.confirm))0;A[a](t.dataset.x);draw();return}
 const c=e.target.closest('[data-cov]');
 if(c){const off=S.off;S=fresh();S.off=off;const[v,arg='']=c.dataset.cov.split(':');if(!PUBLIC.includes(v))S.session=true;S.stack=[['today','']];nav(v,arg);
  if(v==='attview'){}if(c.dataset.id==='6.3-F1')S.trials[0].status='Accepted';if(c.dataset.id==='6.2-F2')S.stack=[['trials','']];if(c.dataset.id==='1.1-F7')S.stack=[];draw();$('#phone').scrollIntoView({block:'nearest'})}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.closest('#main')){const p=$('#main .btn.p.w:not([disabled])');if(p){e.preventDefault();p.click()}}});
document.addEventListener('input',e=>{const k=e.target.dataset?.f;if(k){S.form[k]=e.target.value;if(S.form.review){S.form.review=false}}});
document.addEventListener('change',e=>{if(e.target.dataset?.f&&e.target.tagName==='SELECT'){S.form[e.target.dataset.f]=e.target.value;if(e.target.dataset.f==='pb')S.form.kids=[];draw()}});
$('#off').onchange=e=>{S.off=e.target.checked;S.flash=null;draw()};
$('#role').onchange=e=>{S.role=e.target.value;S.stack=[];S.flash=null;S.session=true;nav('today');draw()};
$('#ids').onchange=e=>document.body.classList.toggle('noids',!e.target.checked);
$('#reset').onclick=()=>{S=fresh();draw()};
$('#jmap').onclick=()=>{S=fresh();A.tmap();draw();$('#phone').scrollIntoView({block:'nearest'})};
$('#start').onclick=()=>{S=fresh();S.session=true;nav('today');draw();$('#phone').scrollIntoView({block:'nearest'})};
$('#expire').onclick=()=>{S.owner=S.owner||'meera@creative.test';A.expire();draw()};
const total=COV.flatMap(g=>g[1].split(';')),cnt=k=>total.filter(r=>(r.split('|')[3]||'C')===k).length;
$('#cov').innerHTML=`<p class="m">${total.length} requirements. <b>${cnt('C')} clickable</b>, ${cnt('S')} simplified, ${cnt('N')} not demonstrated. “Clickable” means the main flow works on sample data. It does not mean every rule or test case in your document is covered.</p>`+COV.map(([g,s])=>`<details><summary>${g}</summary>${s.split(';').map(r=>{const[id,name,to,k='C']=r.split('|');return `<div class="cov"><span>${id}</span><span>${name}</span>${pill({C:'Clickable',S:'Simplified',N:'Not shown'}[k],{C:'g',S:'a',N:'r'}[k])}<button type="button" class="btn" data-cov="${to}" data-id="${id}" aria-label="Open ${id} ${name}">Open</button></div>`}).join('')}</details>`).join('');
S=fresh();S.session=true;S.view='journeys';draw();
