/* ===== APP SHELL: lanes, lifecycle snapshots, actions, architecture lens and engine inspector ===== */
const stages=[['welcome','New · discovery'],['profile','Profile & style'],['first','First batch created'],['studentsOnly','Students only'],['combined','Students + batches'],['courseOnly','Batch + course only'],['courseReady','Course confirmed'],['live','Class in progress'],['after','Class completed'],['feedbackReady','Feedback review'],['published','Page published · enquiry'],['regular','Returning · active'],['lapsed','Returning · inactive']];
const rationale={welcome:'Value-first entry with invitation-aware copy; no compulsory tour.',profile:'Minimum profile: name and subject; specialisation, avatar presentation and skin tone are optional and changeable (1.01–1.03, 2.02, 2.08).',style:'Progressive profiling: optional style, coach type, age and mode refine plans and copy (1.05, 1.07). Gender never drives theme or content.',batch:'Batch creation stays the primary operation; enrichment can never fail it (Pipeline A).',today:'Composed by the Dynamic Experience Engine: eligibility, relevance, priority, frequency (M3, 16.03).',plan:'Session plan from the Curriculum Engine scaled to duration; physical subjects gated on age and equipment (M11, P12).',public:'Only approved fields; unlisted token link; noindex (M8, D-V4P-03).',faq:'Deterministic intents, Hinglish and typo tolerant; missing facts are said to be missing (M10).',assets:'One identity, many formats; no child data, no member counts, no invented facts (M9).',simulator:'Illustrative only; your assumptions; no demand forecast (M7).',settings:'Provenance shown for every personalised value; reset restores suggestions (1.10).',engine:'Inspector for the founder; not a coach-facing screen in the build.'};
function phone(id,r){const el=$(id);el.style.setProperty('--accent',s.theme);if(!r){el.innerHTML=`<div class="status"><span>9:41</span><span>●●● ▰</span></div><div class="phonebody" style="display:grid;place-items:center"><div class="empty">${ic('arrow')}<h2>Choose a card</h2><p>Its destination appears here.</p></div></div>`;return}
 const navVisible=!['welcome','inviteReview','inviteExpired','auth','profile','style','workspace','choose','batch','batchDone','public','faq','enquiry','parent','sent'].includes(r);
 let body;try{body=renderRoute(r)}catch(e){console.error(e);body=head('Something went wrong')+'<div class="empty"><p>This screen could not load. Other cards still work.</p></div>'}
 el.innerHTML=`<div class="status" style="position:relative"><span>9:41</span><span>●●● ▰</span>${fr(rationale[r]||'Focused destination; the coach keeps control of changes and sharing.')}</div><div class="phonebody">${body}</div>${navVisible?nav(r):''}`}
function logApi(r){const a=ARCH[r];if(!a||a.api==='—')return;trace.unshift(`${new Date(NOW).toTimeString().slice(0,5)} · ${a.hook} → ${a.api} → ${a.service}`);trace=trace.slice(0,8)}
function archPanel(){const r=right||left,a=ARCH[r];if(!archOn)return '';if(!a)return `<div class="arch"><b>${titles[r]}</b> · presentation only (no service call).</div>`;
 const chain=[['UI',titles[r]],['Hook',a.hook],['API',a.api],['Service',a.service],['Domain',a.domain],['Repository',a.repo]];
 return `<div class="arch"><div class="archhead"><span class="eyebrow accent">ARCHITECTURE LENS · ${esc(titles[r]).toUpperCase()}</span><span class="small">${esc(a.reqs)}</span></div><div class="chain">${chain.map(([k,v])=>`<div class="link"><small>${k}</small><b>${esc(v)}</b></div>`).join('<span class="arr">→</span>')}</div><div class="small">Modules: ${a.mods.map(m=>`<span class="mod">${m} · ${MODULES[m-1][0]}</span>`).join(' ')||'—'}</div><div class="small">Events: ${a.events.join(', ')||'—'} · Pipeline: ${esc(a.pipeline)}</div>${Analytics.log.length?`<details><summary>Product events, privacy-safe (16.11)</summary><pre tabindex="0">${Analytics.log.map(esc).join('\n')}</pre></details>`:''}${trace.length?`<details><summary>API trace (last ${trace.length})</summary><pre tabindex="0">${trace.map(esc).join('\n')}</pre></details>`:''}</div>`}
function enginePanel(){if(!engineOn||(left!=='today'&&right!=='today'))return '';const d=Experience.decide(s);const ctx=d.context;
 return `<div class="arch"><div class="archhead"><span class="eyebrow accent">DYNAMIC EXPERIENCE ENGINE · LIVE</span><span class="small">context → eligibility → relevance → priority → frequency → composer</span></div><div class="engine"><div><small>CoachContext (provenance)</small><pre tabindex="0">${esc(JSON.stringify(ctx,null,1)).replace(/(declared|observed|inferred|missing)/g,'<span class="src $1">$1</span>')}</pre></div><div><small>ExperienceCard[] sent to the registry</small><pre tabindex="0">${esc(JSON.stringify(d.cards.slice(0,3),null,1))}${d.cards.length>3?`\n… ${d.cards.length-3} more`:''}</pre><small>Left out</small><pre tabindex="0">${esc(d.excluded.map(x=>x.join(': ')).join('\n')||'none')}</pre></div></div></div>`}
function render(){const l=$('left'),r=$('right'),ls=l.querySelector('.phonebody')?.scrollTop||0,rs=r.querySelector('.phonebody')?.scrollTop||0,lr=l.dataset.route,rr=r.dataset.route;phone('left',left);phone('right',right);l.dataset.route=left;r.dataset.route=right||'';if(lr===left)l.querySelector('.phonebody').scrollTop=ls;if(rr===right&&r.querySelector('.phonebody'))r.querySelector('.phonebody').scrollTop=rs;
 $('leftLabel').textContent=titles[left];$('rightLabel').textContent=right?'02 · '+titles[right]:'02 · Destination';$('promote').disabled=!right;$('promote').style.opacity=right?'1':'.4';
 $('stages').innerHTML=stages.map(([k,t],i)=>`<button class="stage ${s.stage===k?'active':''}" data-stage="${k}"><span class="n">${pad(i+1)}</span>${t}</button>`).join('');
 const p=pack(s);$('quick').innerHTML=[['Subject','subjectLabel',PACK_ORDER.map(k=>PACKS[k].subject)],['Specialisation','spec',p.specs],['Teaching style','style',Object.keys(STYLES)],['Avatar','gender',['female','male','neutral']],['Skin tone','skin',Object.keys(SKINS)],['Coach type','role',COACH_TYPES],['Language','lang',['en','hi']],['Also teaches','pack2',['',...PACK_ORDER.filter(k=>k!==s.pack)]]].map(([l,k,vals])=>`<label class="small">${l}<select class="select" data-quick="${k}">${vals.map(v=>`<option ${s[k]===v?'selected':''} value="${esc(v)}">${v===''?'Nothing else':PACKS[v]&&k==='pack2'?PACKS[v].subject:LABELS[v]||v}</option>`).join('')}</select></label>`).join('');
 $('panels').innerHTML=enginePanel()+archPanel();
 $('trail').innerHTML=`<b style="color:#f9fbfd">${esc(s.name)} · ${esc(p.subject)}${s.spec&&!s.spec.startsWith('General')?' ('+esc(s.spec)+')':''} · ${esc(s.style)} · ${esc(s.role)}</b> &nbsp;/&nbsp; ${stages.find(x=>x[0]===s.stage)?.[1]||s.stage} &nbsp;/&nbsp; ${titles[left]}${right?' → '+titles[right]:''}<br><span style="font-size:11px">${s.batch?s.times.length+' batches · '+s.days.join('/'):'No batches'} · ${s.students.length} students · ${s.course?'Course confirmed':'Course optional'} · ${s.published?'Published page (demo, unlisted)':'Private page draft'} · theme ${esc(s.theme)} · ${s.lang==='hi'?'Hindi':'English'}</span>`}
function open(r,lane='left'){if(!titles[r])return;if(r!=='public')s.previewDraft=false;logApi(r);if(lane==='left'){right=r;history=[]}else{if(right!==r)history.push(right);right=r}render()}
function commit(r){if(left!==r)leftHistory.push(left);left=r;right=null;history=[];render()}
function toast(t){document.querySelector('.toast')?.remove();const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.textContent=t;document.body.append(el);setTimeout(()=>el.remove(),2600)}
function setPack(k,src='declared'){s.pack=k;s.planApproved=false;s.alts={};s.weeks=null;if(s.pack2===k)s.pack2='';s.packSrc=src;const P=PACKS[k];s.subjectLabel=P.subject;if(s.themeSrc!=='declared')s.theme=P.color;if(!P.specs.includes(s.spec)){s.spec=P.specs[0];s.specSrc='inferred'}if(P.physical&&s.dur===60&&!s.durSet)s.dur=45;s.durLabel=String(s.dur);s.planDurLabel=String(s.dur);s.assetsStale=s.published}
function snapshot(stage){document.querySelector('.toast')?.remove();const keep=s&&s._custom?{...s}:null;s=fresh();if(keep)['name','pack','pack2','spec','role','gender','skin','style','age','mode','lang','theme','packSrc','specSrc','styleSrc','themeSrc','avatarSrc','dur'].forEach(k=>s[k]=keep[k]),s._custom=true;s.subjectLabel=pack(s).subject;s.durLabel=String(s.dur);s.planDurLabel=String(s.dur);s.ideaMinLabel='30';
 if(!keep&&['welcome','profile'].includes(stage)){s.gender='neutral';s.avatarSrc=undefined}else if(!keep)s.avatarSrc='declared'; // 1.01: neutral and “Not set” until the coach chooses
 s.stage=stage;left=stage==='welcome'?'welcome':stage==='profile'?'profile':'today';right=null;history=[];leftHistory=[];trace=[];
 if(!['welcome','profile','studentsOnly'].includes(stage))s.batch=true;
 if(['studentsOnly','combined','courseReady','live','after','feedbackReady','published','regular','lapsed'].includes(stage))s.students=['Aarav','Riya','Kabir','Meera'];
 if(s.batch&&s.students.length&&stage!=='combined')s.assigned=[...s.students];
 if(['courseOnly','courseReady','live','after','feedbackReady','published','regular','lapsed'].includes(stage)){s.course=true;s.planApproved=true;s.prep=Domain.plan(s).title}
 if(stage==='live')s.status='live';
 if(['after','feedbackReady','published','regular','lapsed'].includes(stage)){s.status='done';s.notes=`Aarav joined in confidently with today’s ${pack(s).subject.toLowerCase()} activity.`}
 if(['feedbackReady','published','regular','lapsed'].includes(stage)){s.attendance={Aarav:'Present',Riya:'Present',Kabir:'Absent',Meera:'Present'};s.invite=true;s.feedback='Aarav joined in confidently today. Keep encouraging small steps at home.'}
 if(['published','regular'].includes(stage)){s.venue=s.venue||'Indiranagar, Bengaluru';s.bio='';if(stage==='regular')s.lastTaughtWeek=0;s.roadmapApproved=true;Domain.approveRoadmap(s);Domain.publish(s)}
 if(stage==='published'){s.enquiry=true;s.parentName='Fictional parent';s.enquiryText='Interested in the 5 PM batch.';s.status='scheduled'}
 if(stage==='regular'){s.sent=true;s.status='scheduled';s.saved=[s.pack+'-0'];s.celebrated=true}
 if(stage==='lapsed'){s.status='scheduled';s.celebrated=true}
 if(stage!=='first')s.celebrated=true;if(!s.pub||!s.pub.page)s.pub={...(s.pub||{}),page:Domain.snapshot(s)};render()}
function updateStage(){if(s.batch&&s.students.length)s.stage=s.course?'courseReady':'combined';else if(s.batch)s.stage=s.course?'courseOnly':'first';else if(s.students.length)s.stage='studentsOnly';else s.stage='profile'}
function handle(a,lane){const p=pack(s);switch(a){
 case'verify':if($('entry').value==='return'){snapshot('regular');break}s.stage='profile';open('profile',lane);break;
 case'returnIn':snapshot('regular');break;
 case'classify':{const k=Domain.classify(s.describe||'');if(k==='general'){toast('We could not tell the subject. Pick it below; nothing is guessed.');break}setPack(k,'declared');const sp=Domain.detectSpec(s.describe,k);if(sp){s.spec=sp;s.specSrc='declared'}toast(`Found: ${PACKS[k].subject}${sp?' · '+sp:''}. Change it any time.`);render();break}
 case'previewDraft':s.previewDraft=true;open('public',lane);s.previewDraft=true;render();break;
 case'addTime':{const v=s.times.at(-1)||'15:00',h=(Number(v.slice(0,2))+1)%24;s.times.push(pad(h)+v.slice(2));render();break}
 case'makeBatch':{Analytics.track('batch_created',s);if(!s.days.length||!s.times.length){toast('Choose days and timings first.');break}const m=s.times.map(toMin).sort((a,b)=>a-b);if(m.some((v,i)=>i>0&&v-m[i-1]<s.dur)){toast('Two batch timings overlap. Please adjust.');break}s.times.sort();s.batch=true;s.celebrated=false;updateStage();const lbl=(s.batchName||'').trim(),le=lbl?Domain.validate(lbl,s.students,s.name):null;if(le){toast(le+' Timings saved; your page keeps the previous label.');render();break}if(lbl){s.pubLabels=[...(s.pubLabels||[])];s.pubLabels[0]=lbl}open('batchDone',lane);break}
 case'home':commit('today');break;
 case'celebrated':s.celebrated=true;render();break;
 case'addStudents':{const ns=s.importText.split(/[\n,]/).map(n=>n.trim()).filter(Boolean);if(!ns.length){toast('Add at least one name.');break}s.students=[...new Set([...s.students,...ns])];s.selected=s.students[0];updateStage();const iss=Domain.recheck(s);commit('today');toast(Object.keys(iss).length?`A published field named a learner and was removed from your page: ${Object.keys(iss).join(', ')}.`:`${ns.length} names reviewed. Your student list is ready.`);break}
 case'saveAssign':updateStage();commit('today');toast('Batch members saved');break;
 case'confirmCourse':if(!s.batch){toast('Create a batch before confirming its course.');open('batch',lane);break}s.course=true;updateStage();toast('Your course is ready (curriculum v1 kept until you accept an update)');render();break;
 case'savePrep':toast('Plan saved');open('class',lane);break;
 case'usePlan':if(Domain.plan(s,s.dur,s.planBatch??Domain.nextBatch(s)).gated){toast('Add your learners’ age group and equipment first.');break}s.planApproved=true;Analytics.track('plan_approved',s);s.prep=Domain.plan(s,s.planDur||s.dur,s.planBatch??Domain.nextBatch(s)).stages.map(x=>x.n).join(' · ');toast('Saved to your next class');render();break;
 case'altPlan':{const b=s.planBatch??Domain.nextBatch(s);s.alts={...(s.alts||{}),[b]:((s.alts||{})[b]||0)+1};s.planApproved=false;render();break}
 case'reusePlan':toast(`Plan applied to ${s.times.length-1} more ${s.times.length===2?'batch':'batches'}`);break;
 case'saveIdea':{Analytics.track('idea_saved',s);const t=Domain.tryThis(s);if(t&&!s.saved.includes(t.id))s.saved.push(t.id);render();toast('Saved to your ideas');break}
 case'useIdea':{const t=Domain.tryThis(s);s.prep=(s.prep?s.prep+'\n':'')+(t?t.title:'');s.planApproved=true;toast('Added to the explore stage of your next class');open('plan',lane);break}
 case'dismissIdea':{const t=Domain.tryThis(s);if(t)s.notRelevant.push(t.id);s.dismissed.tryThis=true;toast('You’ll see fewer ideas like this for 30 days');commit('today');break}
 case'resetIdeas':s.notRelevant=[];s.dismissed={};s.ideaMinutes=30;s.ideaMinLabel='30';render();toast('Discovery preferences reset');break;
 case'approveRoadmap':{const r=Domain.approveRoadmap(s);if(!r.ok){toast(Object.values(r.errors)[0]+' Parents still see the last approved themes.');render();break}s.roadmapApproved=true;s.course=true;toast('Roadmap approved: parents see these themes in the app');render();break}
 case'publish':{Analytics.track('page_publish_tapped',s);const was=s.published,r=Domain.publish(s);if(r.ok)s.pubIssues={};if(!r.ok){toast(Object.values(r.errors)[0]+' Nothing was published.');render();break}s.assetsStale=false;s.previewDraft=false;open('public',lane);toast(was?'Changes published (demo, unlisted link)':'Published in this demo only (unlisted link)');break}
 case'unpublish':s.published=false;render();toast('Page unpublished');break;
 case'shareAsset':if(!s.published&&!academyCoach()){toast('Publish your page before sharing a live link.');open('pageEdit',lane)}else toast('Share preview only. Nothing sent.');break;
 case'copyMsg':toast('Copied (demo)');break;
 case'regen':s.assetsStale=false;render();toast('Assets regenerated');break;
 case'askFaq':s.faq=Domain.faq(s,s.faqQuery||'');render();break;
 case'submitEnquiry':if(!s.parentName||!s.enquiryContact){toast('Enter your name and contact number.');break}if(!s.consent){toast('Please agree to share your details with the coach.');break}s.enquiry=true;open('inbox',lane);toast('Enquiry received in demo inbox');break;
 case'offerTrial':toast('Trial offered using your existing trial rules (seat held 48 hours)');break;
 case'inviteParent':if(!s.students.includes(s.selected)||!String(s.parentContact||'').trim()){toast('Select a student and enter a parent contact first.');break}s.invite=true;render();toast('Demo parent connection confirmed. No message sent.');break;
 case'recordFee':if(!s.students.includes(s.selected)||!(Number(s.feeRecorded)>0)){toast('Select a student and enter a positive amount.');break}s.feeRecords??={};s.feeRecords[s.selected]=Number(s.feeRecorded);render();toast('Private fee record saved in demo');break;
 case'saveScenario':toast('Scenario saved privately');break;
 case'startClass':if(!s.batch){toast('Create a batch first.');open('batch',lane);break}s.stage='live';s.status='live';commit('today');break;
 case'finishClass':s.stage='after';s.status='done';commit('today');break;
 case'saveAttendance':toast('Attendance saved');open('class',lane);break;
 case'voice':s.notes='Sample voice transcript: '+(s.selected||'The student')+' joined in confidently today.';render();toast('Sample transcription loaded');break;
 case'saveNotes':toast('Private note saved');open('class',lane);break;
 case'draftFeedback':if(!s.notes.trim()){toast('Add a real observation first.');break}s.feedback=s.notes;render();break;
 case'shareFeedback':if(!s.invite){toast('Confirm an authorised parent connection before sharing.');open('connect',lane);break}if(!s.feedback.trim()){toast('Write feedback before sharing.');break}s.sent=true;s.stage='regular';open('sent',lane);toast('Delivered privately in Parent Plus (simulated)');break;
 case'regular':s.stage='regular';s.status='scheduled';commit('today');break;
 case'resetPersona':{const keepName=s.name;const was=pi;s.themeSrc=s.avatarSrc=s.styleSrc=undefined;const P0=PERSONAS[was]||PERSONAS[0];Object.assign(s,{gender:'neutral',skin:P0.skin,style:P0.style,lang:P0.lang,theme:pack(s).color,name:keepName});toast('Reset to suggested');render();break}
 case'v4look':s.v4look=!s.v4look;if(s.v4look){s.prevTheme=s.theme;s.theme='#3abeff'}else s.theme=s.prevTheme||pack(s).color;toast(s.v4look?'Original V4 look: no personalised artwork or accent':'Personalised look restored');render();break;
 case'saveFaq':{Analytics.track('faq_updated',s);const e=Domain.check(s,Object.entries(s.faqCustom||{}).map(([k,x])=>['faq.'+k,x]));if(Object.keys(e).length){toast(Object.values(e)[0]+' Nothing was published.');render();break}if(!s.published){toast('Saved as a draft. Parents see them when you publish your page.');render();break}const r=Domain.publish(s);toast(r.ok?'Answers published with your page.':Object.values(r.errors)[0]+' Nothing was published.');render();break}
 case'applyPreview':s.times=Domain.preview(s,10).moved;toast('Timings updated (demo). Families hear only if you send a notice.');render();break;
 case'contactDemo':toast('Opens the coach’s chosen contact app (demo). Child details are never sent.');break;
 case'reschedule':toast('Proposed change saved. Families are told only when you send a notice.');open('schedule',lane);break;
 case'cancelDay':s.cancelled=['2026-12-16'];toast('Wednesday 16 Dec cancelled (demo)');open('observations',lane);break;
 case'back':if(lane==='right'){right=history.pop()||null;render()}else{left=leftHistory.pop()||(s.stage==='welcome'||s.stage==='profile'?'welcome':'today');right=null;history=[];render()}break;}}
function setValue(k,v,src){if(k==='qrStyle'){s.qrStyle=v;s.qrBranded=v==='Branded';return}if(k==='planBatch'){s.planBatch=Number(v);s.planAlt=0;return}if(k==='role'){s.role=v;s.assetsStale=s.published;return}if(k==='mode'){s.mode=v;if(src)s.modeSrc=src;return}if(k==='spec'){s.planApproved=false;s.weeks=null}if(k==='subjectLabel'){const key=PACK_ORDER.find(x=>PACKS[x].subject===v);if(key)setPack(key,src||'declared');return}
 if(k==='durLabel'){s.dur=Number(v);s.durSet=true;s.durLabel=v;s.planDurLabel=v;return}if(k==='planDurLabel'){s.planDur=Number(v);s.planDurLabel=v;return}if(k==='ideaMinLabel'){s.ideaMinutes=Number(v);s.ideaMinLabel=v;return}
 s[k]=v;if(src){if(k==='theme')s.themeSrc=src;if(k==='gender'||k==='skin')s.avatarSrc=src;if(k==='style')s.styleSrc=src;if(k==='spec')s.specSrc=src}if(['name','gender','skin','theme','spec','style','lang'].includes(k)&&s.published)s.assetsStale=true}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const lane=b.closest('#right')?'right':'left',d=b.dataset;
 if(d.jump){(d.jump==='controls'?document.querySelector('.rail'):$(d.jump).parentElement).scrollIntoView({block:'start'});return}
 if(d.stage){snapshot(d.stage);return}
 if(d.go){open(d.go,lane);return}
 if(d.act){handle(d.act,lane);return}
 if(d.set){const[k,v,src]=d.set.split('|');setValue(k,v,src);render();return}
 if(d.tpl){const[n,days,times,m]=d.tpl.split('|');s.batchName=n;s.days=days.split(',');s.times=times.split(',');s.dur=Number(m);s.durLabel=m;s.durSet=true;render();return}
 if(d.opp){s.batchName=d.opp;s.days=['Sat'];s.times=['10:00'];s.dur=90;s.durLabel='90';s.durSet=true;Analytics.track('opportunity_to_batch',s);open('batch',lane);toast('Draft prefilled. Nothing is saved until you create it.');return}
 if(d.move){const[i,dir]=d.move.split('|').map(Number);s.weeks??=Domain.roadmap(s).map(x=>x.theme);const j=i+dir;if(j>=0&&j<s.weeks.length){[s.weeks[i],s.weeks[j]]=[s.weeks[j],s.weeks[i]]}render();return}
 if(d.equip){const[k,x]=d.equip.split('|');s.equip={...(s.equip||{})};const cur=s.equip[k]||[];s.equip[k]=cur.includes(x)?cur.filter(y=>y!==x):[...cur,x];s.planApproved=false;render();return}
 if(d.gal){s.gallery=s.gallery.includes(d.gal)?s.gallery.filter(x=>x!==d.gal):[...s.gallery,d.gal];render();return}
 if(d.chan){s.channels=s.channels.includes(d.chan)?s.channels.filter(x=>x!==d.chan):[...s.channels,d.chan];render();return}
 if(d.prefbatch){s.prefBatch=d.prefbatch;open('enquiry',lane);return}
 if(d.dismiss){Analytics.track('card_dismissed:'+d.dismiss,s);s.dismissed[d.dismiss]=true;toast('Hidden for now. Reset any time in Saved ideas.');render();return}
 if(d.day){s.days=s.days.includes(d.day)?s.days.filter(x=>x!==d.day):['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].filter(x=>x===d.day||s.days.includes(x));render();return}
 if(d.remove!==undefined){s.times.splice(Number(d.remove),1);render();return}
 if(d.import){s.importText=d.import==='manual'?'':d.import==='contacts'?'Aarav\nRiya':d.import==='voice'?'Kabir\nMeera':'Aarav\nRiya\nKabir\nMeera';open('reviewImport',lane);return}
 if(d.student){s.selected=d.student;open('student',lane);return}
 if(d.faq){s.faq=Domain.faq(s,d.faq);render();return}
 if(d.att){const[n,v]=d.att.split('|');s.attendance[n]=v;render();return}
 if(d.skill){s.notes=(s.notes?s.notes+' · ':'')+d.skill;render();return}
 if(d.fbchip){s.feedback=(s.feedback?s.feedback+' ':'')+`${d.fbchip}:`;render();return}
 if(d.mark){const[id,x]=d.mark.split('|');const key=id+x;s.marks=s.marks.includes(key)?s.marks.filter(m=>m!==key):[...s.marks,key];if(x==='Not relevant'&&!s.notRelevant.includes(id))s.notRelevant.push(id);render();return}});
document.addEventListener('input',e=>{const d=e.target.dataset;if(d.faqc){s.faqCustom[d.faqc]=e.target.value}if(d.range==='saveMin'){s.saveMin=Number(e.target.value);const w=Domain.weekly(s);document.querySelectorAll('[id="v-saveMin"]').forEach(x=>x.textContent=s.saveMin);document.querySelectorAll('[id="saveOut"]').forEach(x=>x.textContent=`About ${Math.round(w.weekly*s.saveMin/6)/10} hours a week, by your estimate.`);return}if(d.field){s[d.field]=e.target.value;if(['bio','venue','name'].includes(d.field)&&s.published)s.assetsStale=true}if(d.time!==undefined)s.times[Number(d.time)]=e.target.value;if(d.stagein!==undefined){const b=s.planBatch??Domain.nextBatch(s);s.stageEdits??={};s.stageEdits[`${b}:${d.stagein}`]=e.target.value}if(d.week!==undefined){s.weeks??=Domain.weeks(s);s.weeks[Number(d.week)]=e.target.value}
 if(d.range){s[d.range]=Number(e.target.value);const r=Domain.simulate(s);document.querySelectorAll('[id="v-'+d.range+'"]').forEach(x=>x.textContent=s[d.range]);document.querySelectorAll('[id="revenue"]').forEach(x=>x.textContent='₹'+r.gross.toLocaleString('en-IN'));document.querySelectorAll('[id="capacity"]').forEach(x=>x.textContent=`${r.enr} potential enrolments · ₹${r.annual.toLocaleString('en-IN')} a year`)}});
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.assign)s.assigned=e.target.checked?[...new Set([...s.assigned,d.assign])]:s.assigned.filter(x=>x!==d.assign);if(d.toggle){s[d.toggle]=e.target.checked;render()}if(d.showbatch!==undefined){const i=Number(d.showbatch),h=(s.hiddenBatches||[]).filter(x=>x!==i);s.hiddenBatches=e.target.checked?h:[...h,i];render()}if(d.field==='selected'||d.field==='pack2'){render()}if(d.quick){s._custom=true;setValue(d.quick,e.target.value,'declared');render()}if(d.range)render()});
$('frtoggle').onclick=()=>{review=!review;$('main').classList.toggle('review',review);$('frtoggle').textContent='FR notes: '+(review?'On':'Off')};
$('archtoggle').onclick=()=>{archOn=!archOn;$('archtoggle').textContent='Architecture: '+(archOn?'On':'Off');render()};
$('enginetoggle').onclick=()=>{engineOn=!engineOn;$('enginetoggle').textContent='Engine: '+(engineOn?'On':'Off');render()};
$('promote').onclick=()=>{if(right){leftHistory.push(left,...history.filter(Boolean));left=right;right=null;history=[];render()}};
$('reset').onclick=()=>{s._custom=false;snapshot('welcome');toast('Journey restarted for '+s.name)};
$('persona').innerHTML=PERSONAS.map((x,i)=>`<option value="${i}">${x.name} · ${PACKS[x.pack].subject} · ${x.role}</option>`).join('');
$('persona').onchange=()=>{const st=s.stage;pi=Number($('persona').value);s._custom=false;snapshot(st)};
$('entry').onchange=()=>snapshot('welcome');
$('index').innerHTML=Object.entries(titles).map(([r,t])=>`<button class="stage" data-go="${r}">${t}</button>`).join('');
$('principles').innerHTML=PRINCIPLES.map(x=>`<li>${x}</li>`).join('');
/* QA hook: lets qa/regress.mjs call the pure validator and rules table directly. */
window.CoachProto={Domain,Experience,ARCH,state:()=>s,SAFETY,SAFE_PRE,SPEC,PACKS,safetyKeyFor:({pack,spec})=>SAFETY[spec]?spec:'pack:'+(PACK_ORDER.find(k=>PACKS[k].subject===pack)||'')};
s=fresh();snapshot('first');open('plan');
