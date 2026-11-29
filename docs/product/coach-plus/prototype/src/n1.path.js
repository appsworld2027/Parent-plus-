/* v3: proposed capabilities. All AI and voice behaviour is simulated with fixed sample text. */
const NEW='<span class="newtag">New · proposed</span>';
const hn=(t,s)=>`<h1>${t}</h1>${s?`<p class="m">${s}</p>`:''}<div>${NEW}</div>`;
const SAMPLES={
clay:{name:'Clay and craft',say:'Pehle mahine mein bachche mitti se dosti karte hain. Roll karna, dabana. Jab bina bole apna shape banane lagte hain, tab hum pinch pot shuru karte hain.',stages:[
 ['Making friends with clay','First 1–3 months of regular classes',['Roll, press and pinch freely','Clean-up routine'],['Touches clay without hesitation','Rolls a coil or ball']],
 ['Shaping with a plan','Often months 3–6',['Pinch pots','Joining two pieces'],['Says what they want to make','Joins pieces so they stay']],
 ['My own piece','Often from month 6',['Plan, make and paint one piece'],['Finishes a piece over two classes','Tells the story of their piece']]]},
dance:{name:'Dance',say:'First we find the beat with clapping and walking. When a child can follow me without stopping, we join two or three steps.',stages:[
 ['Finding the beat','First 1–3 months of regular classes',['Clap and walk to a beat','Warm-up moves'],['Claps with the music','Joins the warm-up']],
 ['Joining steps','Often months 3–6',['Short two or three step sequences'],['Joins a short sequence','Remembers a step next class']],
 ['Showing a dance','Often from month 6',['A short group piece'],['Completes the piece with the group']]]},
karate:{name:'Karate',say:'Safety and listening come first. Then stance and basic blocks. Kata only when balance is steady.',stages:[
 ['Safe and ready','First 1–3 months of regular classes',['Listening signals','Falling and spacing safely'],['Stops on the signal','Keeps a safe space']],
 ['Stance and basics','Often months 3–6',['Basic stance, block and punch'],['Holds stance briefly','Copies a block']],
 ['First sequence','Often from month 6',['A short kata'],['Links moves in order']]]},
phonics:{name:'Early phonics',say:'We start with listening for sounds. Letters come after. Blending only when single sounds are easy.',stages:[
 ['Listening for sounds','First 1–3 months of regular classes',['Rhymes and sound games'],['Hears a first sound','Enjoys a rhyme']],
 ['Sounds and letters','Often months 3–6',['Match sounds to letters'],['Says the sound for some letters']],
 ['Blending','Often from month 6',['Blend short words in play'],['Blends two or three sounds']]]}};
const QS=['What do you do with a new child in the first month?','What tells you a child is ready for the next thing?','What do your children usually enjoy or find hard?','What might a parent notice after three months of regular classes?'];
const mkStages=k=>SAMPLES[k].stages.map(([n,w,a,s])=>({name:n,when:w,acts:[...a],signs:[...s]}));
const mkPath=(k,status)=>({kind:k,status,version:status==='Approved'?1:0,stages:mkStages(k),history:[],source:'Coach talk (simulated AI draft)'});
const LV=['Tried','With help','On own'];
const _fresh=fresh;
fresh=function(){const s=_fresh();
 s.batches.forEach(x=>{x.bring='Apron or an old T-shirt';x.venue=x.id==='b3'?'Society hall (rented)':'Home studio';x.makeup='One make-up class a month, if there is a seat'});
 s.classes.push({id:'c7',b:'b1',date:'2026-11-24',start:'17:00',end:'18:00',room:'Room 1',status:'Completed',att:{marks:Object.fromEntries(s.students.filter(k=>k.batches[0].b==='b1').map((k,i)=>[k.id,i===2?'Absent':'Present'])),by:'Meera',at:'24 Nov 18:04'},hist:[],why:'',old:[]});
 s.students.forEach((k,i)=>k.card=i===0?{contact:'Mother · sample number not stored',health:'Peanut allergy. From mother, confirmed 2 Nov.',pickup:'Mother or grandfather',consent:true}:i===3?{contact:'Father · sample number not stored',health:'',pickup:'Father only',consent:true}:null);
 s.paths={};s.talk=null;s.obs=[];s.wraps={};s.cards={};s.waitlist=[{id:'w1',child:'Mira',parent:'Anita',b:'b3',since:'12 Nov',state:'Waiting'},{id:'w2',child:'Veer',parent:'Sameer',b:'b3',since:'20 Nov',state:'Waiting'}];
 s.page={shared:false,off:false,about:'Small clay and art batches. We go slow and let children make their own choices.',area:'Baner, Pune',seats:true,shares:0};
 s.week=[{id:'x1',date:'2026-11-28',start:'09:30',end:'10:45',place:'Little Steps Academy · Aundh',src:'Academy membership'},{id:'x2',date:'2026-11-28',start:'16:30',end:'17:15',place:'Private lesson · Balewadi',src:'Added by you'},{id:'x3',date:'2026-12-01',start:'15:00',end:'16:30',place:'Little Steps Academy · Aundh',src:'Academy membership'}];
 s.venues=[{name:'Society hall (rented)',slot:'Sat 11:00–12:30',rent:3000,approval:'Committee approval noted by coach',ends:'2026-12-31'},{name:'Home studio',slot:'Tue, Thu, Sat evenings',rent:0,approval:'Not recorded',ends:''}];
 s.plansx=[{id:'p1',s:'s1',type:'Class pack',amt:1600,total:8,used:6,paid:true},{id:'p2',s:'s12',type:'Camp',amt:2000,total:5,used:0,paid:false}];
 s.checked={};s.unwell=null;s.tour=null;return s};
/* helpers used by tour steps: put the sample into the state a step needs */
const needPath=(bid='b1')=>{if(!S.paths[bid]||S.paths[bid].status!=='Approved')S.paths[bid]=mkPath('clay','Approved')};
const needObs=()=>{needPath();if(S.obs.length)return;const add=(s,sign,lv,date,note='')=>S.obs.push({s,b:'b1',cls:date==='2026-11-24'?'c7':'c0',date,sign,lv,note,v:1});add('s0','Rolls a coil or ball','With help','2026-11-24');add('s0','Touches clay without hesitation','On own','2026-11-26','Started straight away today.');add('s0','Rolls a coil or ball','On own','2026-11-26');add('s1','Rolls a coil or ball','Tried','2026-11-26');add('s3','Touches clay without hesitation','With help','2026-11-24')};
const pathOf=b=>{const p=S.paths[b];return !p?null:p.status==='Approved'?p:p.live||null};
/* TEACHING PATH */
V.paths=()=>`${hn('My Teaching Path','Your own method in plain words. You do not need a written curriculum.')}${list(myBatches().map(x=>{const p=S.paths[x.id];return item(esc(x.name),p?`${SAMPLES[p.kind].name} · ${p.stages.length} stages`:'Not captured yet',pill(p?p.status+(p.version?' v'+p.version:''):'Start',p?.status==='Approved'?'g':'a'),p?'path':'talk',x.id)}),'Create a batch first.')}${note('A path is optional. Attendance, fees and updates work without it.')}`;
V.talk=()=>{const bid=S.arg||'b1';if(F('mode','talk')==='sample')return `${hn('Start from a sample',esc(bat(bid).name))}${note('Samples are starting points written for this prototype. No expert has reviewed them. Cut and change anything.')}${list(Object.entries(SAMPLES).map(([k,v])=>`<div class="it"><span class="t"><b>${v.name}</b><span>${v.stages.map(x=>x[0]).join(' → ')}</span></span>${b('Use','usesample',bid+':'+k)}</div>`),'')}${b('Back to talking','pick','mode|talk','w')}`;
 const i=Number(F('qi',0)),ans=F('ans',[]);
 return `${hn('Tell us how you teach',`${esc(bat(bid).name)} · about 5 minutes · question ${Math.min(i+1,4)} of 4`)}<div class="bar"><i style="width:${i*25}%"></i></div>
 ${i<4?`<div class="card"><h3>${QS[i]}</h3><p class="m">Speak in English, Hindi or a mix. You can also type.</p>${b('🎙 Record answer (simulated)','rec',String(i),'w')}${area('a'+i,'Your words (check and correct)')}</div><div class="row">${b('Next question','nextq',bid,'p')}${b('Skip','skipq',bid)}</div>`:`<div class="card"><h3>${ans.filter(Boolean).length} of 4 answered</h3><p class="m">The draft uses your words. Nothing is official until you approve it.</p>${b('Create my draft path (simulated AI)','draftpath',bid,'p w')}</div>`}
 ${b('I would rather start from a sample','pick','mode|sample','w')}`};
const REC=[SAMPLES.clay.say,'Jab bachcha khud bole “main yeh banaunga”.','They love painting. Joining two pieces is hard for them.','They sit with the clay longer and make something they can name.'];
A.rec=i=>{S.form['a'+i]=REC[i]};
const step=(skip)=>{const i=Number(F('qi',0)),ans=[...F('ans',[])];ans[i]=skip?'':F('a'+i).trim();if(!skip&&!ans[i])return fail('Record or type an answer, or tap Skip.');S.form.ans=ans;S.form.qi=i+1};
A.nextq=()=>step(false);A.skipq=()=>step(true);
A.draftpath=bid=>{if(!F('ans',[]).filter(Boolean).length)return fail('Answer at least one question, or start from a sample.');if(!online())return;S.paths[bid]=mkPath('clay','Draft');S.talk=F('ans').filter(Boolean);S.stack.push(['paths','']);nav('path',bid);say('Draft ready. This sample always returns the clay path.','g')};
A.usesample=x=>{const[bid,k]=x.split(':');if(!online())return;S.paths[bid]=mkPath(k,'Draft');S.paths[bid].source='Sample, to be edited by coach';nav('path',bid);say('Sample copied as your draft.','g')};
V.path=()=>{const bid=S.arg||'b1',p=S.paths[bid];if(!p)return V.talk();const dr=p.status==='Draft';
 return `${hn(esc(bat(bid).name),`${p.status}${p.version?' · version '+p.version:''} · ${p.source}`)}${dr?note('<b>Draft.</b> '+(p.live?'Parents still see version '+p.live.version+' until you approve this.':'Parents cannot see it.')+' Edit anything that does not sound like you.'):''}${S.talk&&dr?`<details class="card"><summary>Your own words</summary>${S.talk.map(t=>`<p class="m">“${esc(t)}”</p>`).join('')}</details>`:''}
 ${p.stages.map((st,i)=>`<div class="card"><div class="row"><b style="flex:1">${i+1}. ${esc(st.name)}</b>${dr&&p.stages.length>1?b('Remove stage','rmstage',bid+':'+i,'d'):''}</div>${dr?inp('sn'+i,'Stage name',st.name)+inp('sw'+i,'When we usually work on this',st.when):`<p class="m">${esc(st.when)}</p>`}<p class="m"><b>What we do:</b> ${st.acts.map(esc).join(' · ')}</p><p class="m"><b>Signs I look for</b>${dr?' (tap to remove)':''}</p><div class="row">${st.signs.map((g,j)=>dr?b(esc(g)+' ✕','rmsign',`${bid}:${i}:${j}`):pill(esc(g))).join('')}</div>${dr?inp('add'+i,'Add a sign in your words')+b('Add sign','addsign',bid+':'+i):''}</div>`).join('')}
 ${note('The time windows describe <b>what the class works on</b>. They are not deadlines for any child.')}
 ${dr?b('This sounds like me: approve','approvepath',bid,'p w'):`<div class="row">${b('Edit (makes a new draft)','editpath',bid)}${go('See what parents see','pathparent',bid,'p')}</div>`}
 ${p.history.length?`<p class="m">Earlier versions kept: ${p.history.map(v=>'v'+v).join(', ')}. Past notes stay linked to the version used.</p>`:''}`};
const keepEdits=bid=>S.paths[bid].stages.forEach((st,i)=>{st.name=String(F('sn'+i,st.name)).trim()||st.name;st.when=String(F('sw'+i,st.when)).trim()||st.when});
const clearEdits=()=>Object.keys(S.form).filter(k=>/^(sn|sw|add)\d/.test(k)).forEach(k=>delete S.form[k]);
A.rmstage=x=>{const[bid,i]=x.split(':');keepEdits(bid);S.paths[bid].stages.splice(+i,1);clearEdits()};
A.rmsign=x=>{const[bid,i,j]=x.split(':');keepEdits(bid);if(S.paths[bid].stages[i].signs.length<2)return fail('Keep at least one sign in each stage.');S.paths[bid].stages[i].signs.splice(+j,1);clearEdits()};
A.addsign=x=>{const[bid,i]=x.split(':'),t=F('add'+i).trim();if(!t)return fail('Type the sign first.');keepEdits(bid);S.paths[bid].stages[i].signs.push(t);clearEdits()};
const PROMISE=/\b(guarantee|will (learn|master|be able|achieve|become)|by age)\b/i;
A.approvepath=bid=>{keepEdits(bid);const p=S.paths[bid];if(p.stages.some(s=>PROMISE.test(s.name+' '+s.when)))return fail('This reads as a promise about a child. Say what the class works on instead.');if(!online())return;p.version=(p.history.at(-1)||0)+1;p.status='Approved';delete p.live;clearEdits();audit('Approved teaching path v'+p.version);say('Approved. You can now tap topics after class.','g')};
A.editpath=bid=>{const p=S.paths[bid];if(p.version){p.live=JSON.parse(JSON.stringify({...p,live:null}));p.history.push(p.version)}p.status='Draft';p.version=0};
V.pathparent=()=>{const bid=S.arg||'b1',p=pathOf(bid);if(!p)return note('Approve a path first.')+go('Open path','path',bid,'p w');return `${hn('What parents see',esc(bat(bid).name))}${p.stages.map(st=>`<div class="card"><h3>${esc(st.name)}</h3><p class="m"><b>What we work on</b> · ${esc(st.when)}: ${st.acts.map(esc).join(', ')}</p><p class="m"><b>What you may notice:</b> ${st.signs.map(esc).join('; ')}. Each child is different.</p></div>`).join('')}${note('“What has been seen” is added only from what you mark for that child.')}`};
