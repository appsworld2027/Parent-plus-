/* C4 TODAY */
function queues(){
 const q=[];const add=(n,t,s,v,arg,i)=>n&&q.push(item(`${n} ${t}`,s,'',v,arg,`<span class="av" style="background:var(${COL[i%6]})">${n}</span>`));
 const kids=[...new Set(myBatches().flatMap(x=>roster(x.id).map(s=>s.id)))];
 const stale=kids.filter(id=>!S.updates.some(u=>u.state==='Published'&&u.to.includes(id)&&u.date>addDays(TODAY,-7)));
 add(S.trials.filter(t=>t.status==='Requested'&&S.role!=='Coach').length,'trial requests','Waiting for your answer','trials','Requested',5);
 add(stale.length,'children need feedback','Nothing recorded in 7 days','stale','',4);
 const over=visibleInv().filter(i=>invState(i)==='Overdue');
 add(new Set(over.map(i=>i.s)).size,'children with overdue fees',rupee(over.reduce((a,i)=>a+bal(i),0))+' across all months','fees','Overdue',1);
 add(S.students.filter(s=>s.link==='Pending approval'&&kids.includes(s.id)).length,'parent approvals','A parent has claimed a child','approvals','',3);
 add(S.classes.filter(c=>mine(c.b)&&!c.att&&c.status!=='Cancelled'&&c.date<TODAY).length,'past classes without attendance','Past classes','schedule','',0);
 add(S.updates.filter(u=>u.state==='Failed').length,'updates failed','Not visible to parents','updates','',1);
 add(S.threads.filter(t=>t.unread&&S.role!=='Coach').length,'parent messages','Unread','messages','',2);
 add(S.cases.filter(c=>c.status!=='Closed'&&S.role==='Owner').length,'support or safety cases','Open','support','',5);
 return q;
}
V.today=()=>{
 const cl=S.classes.filter(c=>c.date===TODAY&&mine(c.b)).sort((a,z)=>a.start.localeCompare(z.start));
 if(!S.batches.length)return `${h('Good evening, '+esc(S.user),day(TODAY),'4.1-F1')}<div class="card"><h3>Your workspace is ready and empty</h3><p class="m">Add a batch, add children, then schedule a class.</p>${go('Add your first batch','batchedit','new','p w')}</div>`;
 const next=S.classes.filter(c=>mine(c.b)&&c.status==='Scheduled'&&c.date>=TODAY&&!c.att).sort((a,z)=>(a.date+a.start).localeCompare(z.date+z.start))[0];
 const q=queues();
 return `${h('Good evening, '+esc(S.user),day(TODAY),'4.1-F1 4.2-F1 4.2-F2 4.2-F3 4.3-F1')}
 <div class="stats">${[['fees','Fees collected','--mint'],['att','Attendance','--blue'],['upd','Children updated','--sun']].filter(m=>S.role!=='Coach'||m[0]!=='fees').map(([k,t,c])=>`<button type="button" data-a="go" data-x="metric|${k}" style="background:var(${c})"><b>${metric(k).value}</b><span>${t}</span></button>`).join('')}</div>
 ${next?`<div class="hero"><div><small>Next class · ${day(next.date)} ${next.start}</small><br><b>${esc(bat(next.b).name)}</b></div>${go('Open','class',next.id)}</div>`:''}
 <h2>Needs you</h2>${list(q,'All caught up. Everything loaded and nothing is waiting.')}
 <div class="row"><h2 style="flex:1;margin:8px 0">Today’s classes</h2>${go('Full week','schedule')}</div>${list(cl.map(c=>item(`${c.start} ${esc(bat(c.b).name)}`,`${roster(c.b,c.date).length} children · ${c.room} · ${esc(bat(c.b).coach)}`,c.att?pill('Attendance saved','g'):pill(c.status,c.status==='Cancelled'?'r':''),'class',c.id)),'No classes today.')}<div class="row">${cl.filter(c=>c.status!=='Cancelled').map(c=>(!c.att?go('Attendance · '+c.start,'attend',c.id):'')+go('Post update · '+c.start,'post','cls:'+c.id)).join('')}</div>
 <div class="row">${S.role==='Coach'?'':go('Trials','trials','Requested')+go('Messages','messages')}${go('Reports','reports')}</div>`};
V.stale=()=>{const ids=[...new Set(myBatches().flatMap(x=>roster(x.id).map(s=>s.id)))].filter(id=>!S.updates.some(u=>u.state==='Published'&&u.to.includes(id)&&u.date>addDays(TODAY,-7)));return `${h('Children needing feedback','No recorded feedback in 7 days. This says nothing about the child.','4.2-F1')}${list(ids.map(id=>item(esc(stu(id).name),esc(bat(stu(id).batches[0].b).name),'','post',id)),'All caught up.')}`};
function metric(k){
 if(k==='fees'){const r=S.invoices.filter(i=>i.month==='2026-11'&&!i.voided);const t=r.reduce((a,i)=>a+i.amt-i.credit,0),p=r.reduce((a,i)=>a+Math.min(paidOf(i),i.amt-i.credit),0);return{value:t?Math.round(p/t*100)+'%':'No data',def:'Recorded receipts divided by invoiced amount after credits. Excludes voided invoices.',src:`${rupee(p)} of ${rupee(t)} · ${r.length} invoices`,period:'November 2026',to:'fees|All'}}
 if(k==='att'){const m=S.classes.filter(c=>c.att&&mine(c.b)).flatMap(c=>Object.values(c.att.marks));const y=m.filter(v=>v==='Present'||v==='Late').length,d=m.filter(v=>v!=='Excused').length;return{value:d?Math.round(y/d*100)+'%':'No data',def:'Present and late divided by all marks except excused.',src:`${y} of ${d} marks`,period:'All saved classes in sample',to:'schedule|'}}
 const kids=[...new Set(myBatches().flatMap(x=>roster(x.id).map(s=>s.id)))];const y=kids.filter(id=>S.updates.some(u=>u.state==='Published'&&u.to.includes(id)&&u.date>addDays(TODAY,-7))).length;return{value:kids.length?Math.round(y/kids.length*100)+'%':'No data',def:'Enrolled children with at least one published update in 7 days. It does not measure parent reading.',src:`${y} of ${kids.length} children`,period:'Last 7 days',to:'updates|'}
}
V.metric=()=>{const m=metric(S.arg),[v,a]=m.to.split('|');return `${h(m.value,m.period,'4.3-F1')}<div class="card"><h3>Definition</h3><p class="m">${m.def}</p><h3>Source records</h3><p class="m">${m.src}</p><p class="m">Freshness: calculated now from this sample.</p></div>${go('Open source records',v,a,'p w')}`};
