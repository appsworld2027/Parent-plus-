import {chromium,setup} from './mock.mjs';import {PREVIEW,csvAdd} from './lib.mjs';
const F='RESULTS.csv';const R=(id,plan,surface,exp,steps,act,st,reason='',ev='',sev='')=>{csvAdd(F,{row_id:id,plan_ref:plan,persona:'Guest',phase:'Discover',surface,expected_before_run:exp,steps,actual:act,status:st,reason_if_not_pass:st==='PASS'?'':reason,evidence:ev,severity_guess:st==='PASS'?'':sev});console.log(id,st,act.slice(0,300));};
const b=await chromium.launch();
for(const [w,h] of [[1280,800],[1024,600]]){const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();await setup(c,{batches:[{id:'b1',name:'Saturday Sketch Club',seats:'open'}]});await p.goto(PREVIEW+'/c/qa72-art');await p.waitForTimeout(2500);
 const btn=p.getByLabel(/Ask for a trial in/).first();const vis=await btn.isVisible();await btn.scrollIntoViewIfNeeded().catch(()=>{});await p.mouse.move(w/2,h/2);for(let i=0;i<15;i++)await p.mouse.wheel(0,500);await p.waitForTimeout(500);
 const box=await btn.boundingBox();const inView=box&&box.y>=0&&box.y+box.height<=h;await p.screenshot({path:`evidence/Q72-D-${w}.png`});
 const doc=await p.evaluate(()=>({sh:document.documentElement.scrollHeight,ih:innerHeight,bodyScroll:document.body.scrollHeight}));
 R(`Q72-D01-${w}`,'J-GU-1-V4 desktop','desktop reach',`At ${w}x${h} the guest can scroll to and tap the trial request button`,`scroll with mouse wheel x15, locate request button`,`button visible in viewport=${inView}; box=${JSON.stringify(box)}; doc=${JSON.stringify(doc)}`,inView?'PASS':'FAIL','On desktop the page sits in a phone-shaped frame; content below the fold is not reachable by wheel scroll','evidence/Q72-D-'+w+'.png','S2');await c.close();}
await b.close();
