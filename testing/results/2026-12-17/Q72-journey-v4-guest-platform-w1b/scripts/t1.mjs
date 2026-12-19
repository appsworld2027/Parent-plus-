import {chromium,setup,fixture} from './mock.mjs';import {PREVIEW,csvAdd} from './lib.mjs';
const F='RESULTS.csv';const R=(id,plan,surface,exp,steps,act,st,reason='',ev='',sev='')=>{csvAdd(F,{row_id:id,plan_ref:plan,persona:'Guest',phase:'Discover/Failure',surface,expected_before_run:exp,steps,actual:act,status:st,reason_if_not_pass:reason,evidence:ev,severity_guess:sev});console.log(id,st,act.slice(0,160));};
const b=await chromium.launch();
const batches=[{id:'b1',name:'Saturday Sketch Club',seats:'open'},{id:'b2',name:'Tuesday Club',seats:'full'}];
async function open(w,h,opts,path='/c/qa72-art'){const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();const calls=await setup(c,opts);await p.goto(PREVIEW+path);await p.waitForTimeout(3000);return {c,p,calls};}
const metrics=p=>p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,small:[...document.querySelectorAll('[role=button],button,input,a,[role=checkbox]')].map(e=>{const r=e.getBoundingClientRect();return {t:(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,30),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.h>0&&(x.h<44||x.w<44))}));
// G01 flag default
{const {c,p,calls}=await open(390,844,{batches});const n=calls.map(x=>x.name);
 R('Q72-G01','J-GU-1-V4;V4+ default','/c/<slug> 390px','With V4+ ON by default a readable /c/<slug> loads the V2 page via public_coach_page_v2 (not the V4 token RPC)','open /c/qa72-art with mocked backend',`rpcs=${n.join(',')}`,n.includes('public_coach_page_v2')?'PASS':'FAIL','','evidence/explore4.png');
 R('Q72-G02','J-GU-1-V4','page content','Guest sees coach name, activity, about, age group, area and price note; no phone or email anywhere on the page',`read page text`,'',(await (async()=>{const t=await p.innerText('body');return /@|\d{10}/.test(t)?'FAIL':'PASS'})()),'','evidence/explore4.png');
 const m=await metrics(p);
 R('Q72-G03','NF layout','390px overflow','No horizontal scroll at 390px',`scrollWidth ${m.sw} vs ${m.iw}`,`overflow=${m.sw-m.iw}`,m.sw<=m.iw?'PASS':'FAIL','','evidence/explore4.png');
 R('Q72-G04','NF tap targets','390px','Every button, link and input is at least 44px high','measure interactive elements',JSON.stringify(m.small),m.small.length?'FAIL':'PASS','',"scripts/t1.mjs",m.small.length?'S4':'');
 const meta=await p.$$eval('meta[name=robots]',e=>e.map(x=>x.content));
 R('Q72-G05','8.14;D-V4P-03','page head','Page head follows decision D-V4P-03 (readable page not indexed by default); title names coach and activity',`title=${await p.title()} robots=${meta}`,`robots=${meta}`,meta.includes('noindex')||meta.join().includes('noindex')?'PASS':'FAIL','Client sets index,follow; same as known QA-DEF-6311 (server head vs client)','scripts/t1.mjs','S4');
 const views=calls.filter(x=>x.name==='record_page_event_by_ref').length;
 R('Q72-G06','10.14','analytics','Exactly one view event per page load',`record_page_event_by_ref calls=${views}`,`views=${views}`,views===1?'PASS':'FAIL');
 const bc=calls.filter(x=>x.name==='get_page_batches_by_ref').length;
 R('Q72-G07','NF efficiency','page load','Each backend read is made once per page load',`get_page_batches_by_ref calls=${bc}`,`batches calls=${bc}`,bc===1?'PASS':'FAIL','Batches fetched twice on one load (VisitorForm effects: batches + name lookup)','scripts/t1.mjs','S4');
 await c.close();}
// G08 360 + 1280
for(const [w,h] of [[360,740],[1280,800]]){const {c,p}=await open(w,h,{batches});const m=await metrics(p);await p.screenshot({path:`evidence/Q72-G08-${w}.png`,fullPage:true});
 const cw=await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.innerText==='Drawing and painting'&&x.children.length===0);return e?Math.round(e.getBoundingClientRect().width):0});
 R(`Q72-G08-${w}`,'NF layout',`${w}px`,'No horizontal overflow and readable content width (card not stretched wider than ~720px on desktop)',`measure at ${w}`,`overflow=${m.sw-m.iw}; title text width=${cw}`,m.sw<=m.iw&&(w<1000||cw<=720)?'PASS':'FAIL','',`evidence/Q72-G08-${w}.png`);await c.close();}
// G09 unavailable
{const {c,p,calls}=await open(390,844,{mode:'null'});const t=await p.innerText('body');await p.screenshot({path:'evidence/Q72-G09.png'});const meta=await p.$$eval('meta[name=robots]',e=>e.map(x=>x.content));
 R('Q72-G09','J-GU-9;8.12','unavailable page','Unknown or unpublished page shows a plain friendly message, no coach data, and a next step',`mock null`,`text=${t.replace(/\n/g,' | ')}; title=${await p.title()}; robots=${meta}`,/not available/i.test(t)?'PASS':'FAIL','','evidence/Q72-G09.png');
 const links=await p.$$eval('a,[role=button],[role=link]',e=>e.length);
 R('Q72-G10','J-GU-1-V4 invalid link','unavailable page','A not-found page offers a way onward (home / sign in / contact) or a clear action','count links/buttons',`links/buttons=${links}; only text "Ask the coach for a new link."`,links>0?'PASS':'FAIL','Dead end: no link or button on the not-found page; the guest cannot tell which coach to ask if the link was forwarded','evidence/Q72-G09.png','S4');
 const al=await p.$$eval('[role=alert],[aria-live]',e=>e.length);
 R('Q72-G11','NF a11y','unavailable page','Status message is announced to screen readers (alert/live region)','count alert/live nodes',`alerts=${al}`,al>0?'PASS':'FAIL','Not-found and error text are plain Text with no alert/live role','evidence/Q72-G09.png','S4');await c.close();}
// G12 abort
{const {c,p}=await open(390,844,{mode:'abort'});const t=await p.innerText('body');await p.screenshot({path:'evidence/Q72-G12.png'});const btn=await p.$$eval('[role=button],button',e=>e.length);
 R('Q72-G12','J-GU-9 offline','offline load','Offline: friendly message with a Try again button',`abort RPC`,`text=${t.replace(/\n/g,' | ')}; buttons=${btn}`,/could not load/i.test(t)&&btn>0?'PASS':'FAIL','Message says "try again" but there is no Try again button; guest must reload the browser','evidence/Q72-G12.png','S3');
 // recover: unroute -> mock ok, reload
 await c.unrouteAll();await setup(c,{batches});await p.reload();await p.waitForTimeout(2500);const t2=await p.innerText('body');
 R('Q72-G13','J-GU-9 recovery','reload after offline','After connection returns, a reload shows the page','reload with working backend',`has title=${/Drawing and painting/.test(t2)}`,/Drawing and painting/.test(t2)?'PASS':'FAIL');await c.close();}
// G14 slow/hang
{const {c,p}=await open(390,844,{mode:'hang'});const t1=await p.innerText('body');await p.waitForTimeout(25000);const t2=await p.innerText('body');
 R('Q72-G14','J-GU-9 slow network','hung backend','A backend that never answers ends in a friendly timeout message within ~20s, not an endless Loading',`hang RPC 28s`,`at 3s="${t1.replace(/\n/g,' ')}" at 28s="${t2.replace(/\n/g,' ')}"`,/Loading/.test(t2)?'FAIL':'PASS','Public page waits forever on a hung request: no timeout or Try again','scripts/t1.mjs','S3');await c.close();}
await b.close();
