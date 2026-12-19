import {chromium,setup,fixture} from './mock.mjs';import {PREVIEW,csvAdd} from './lib.mjs';
const F='RESULTS.csv';const R=(id,plan,surface,exp,steps,act,st,reason='',ev='',sev='')=>{csvAdd(F,{row_id:id,plan_ref:plan,persona:'Guest',phase:'Failure/Enquiry',surface,expected_before_run:exp,steps,actual:act,status:st,reason_if_not_pass:st==='PASS'?'':reason,evidence:ev,severity_guess:st==='PASS'?'':sev});console.log(id,st,act.slice(0,200));};
const b=await chromium.launch();
const batches=[{id:'b1',name:'Saturday Sketch Club',seats:'open'},{id:'b2',name:'Tuesday Club',seats:'full'}];
async function open(opts,path='/c/qa72-art'){const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const calls=await setup(c,opts);await p.goto(PREVIEW+path);await p.waitForTimeout(2500);return {c,p,calls};}
const txt=p=>p.innerText('body');
const fill=async(p,l,v)=>{await p.getByLabel(l,{exact:true}).first().fill(v)};
const alerts=p=>p.$$eval('[role=alert]',e=>e.map(x=>x.innerText.trim()).filter(Boolean));
async function openForm(p,name='Ask for a trial in Saturday Sketch Club'){await p.getByLabel(name).first().click();await p.waitForTimeout(500);}
const good=async p=>{await fill(p,'Child first name','Aarav');await fill(p,'Child age','8');await fill(p,'Your first name','Priya');await fill(p,'Your phone number','9876543210');};
// E01 consent missing
{const {c,p,calls}=await open({batches});await openForm(p);await good(p);await p.getByLabel('Send request',{exact:true}).click();await p.waitForTimeout(600);const a=await alerts(p);
 R('Q72-E01','10.09;J-GU-9','enquiry form','Sending without ticking consent is refused with a plain message and nothing is sent',`fill valid fields, no consent, send`,`alerts=${a.join('|')}; submit calls=${calls.filter(x=>x.name.startsWith('submit')).length}`,a.length&&!calls.some(x=>x.name.startsWith('submit'))?'PASS':'FAIL');
 await p.screenshot({path:'evidence/Q72-E01.png',fullPage:true});
 // validations
 const cases=[['age 1','Child age','1',/age/i],['age 18','Child age','18',/age/i],['age 1e1','Child age','1e',/age/i]];
 for(const [n,l,v,re] of cases){await good(p);await fill(p,l,v);await p.getByLabel(/I agree/).click().catch(()=>{});await p.getByLabel('Send request',{exact:true}).click();await p.waitForTimeout(400);const a2=await alerts(p);
  R(`Q72-E02-${n.replace(' ','')}`,'J-GU-9 validation','enquiry form',`Invalid ${n} shows an age message`,`${n} then send`,`alerts=${a2.join('|')}`,a2.some(x=>re.test(x))?'PASS':'FAIL');
  const cb=await p.getByLabel(/I agree/).first().getAttribute('aria-checked');if(cb==='true')await p.getByLabel(/I agree/).click();}
 await c.close();}
// E03 phone variants + long note + email in name
{const {c,p,calls}=await open({batches});await openForm(p);await good(p);
 const checkbox=p.getByLabel(/I agree/).first();await checkbox.click();
 const tests=[['phone abc','Your phone number','98765abc10',/phone/i],['phone short','Your phone number','12345',/phone/i],['email in name','Child first name','a@b.com',/first name|child/i],['link in note','Note for the coach','see www.x.com',/links|emails/i]];
 for(const [n,l,v,re] of tests){await good(p);await fill(p,l,v);await p.getByLabel('Send request',{exact:true}).click();await p.waitForTimeout(400);const a2=await alerts(p);
  R(`Q72-E03-${n.replace(/ /g,'')}`,'J-GU-9 validation','enquiry form',`${n} is refused with a plain message`,`${n} then send`,`alerts=${a2.join('|')}`,a2.some(x=>re.test(x))?'PASS':'FAIL');}
 await good(p);const long='x'.repeat(400);await fill(p,'Note for the coach',long);const val=await p.getByLabel('Note for the coach').inputValue();
 R('Q72-E04','J-GU-9 long text','enquiry form','A 400-char note is capped at 200 (or refused), never silently lost beyond what is shown',`type 400 chars`,`field length=${val.length}`,val.length<=200?'PASS':'FAIL','Silent truncation without a counter (R-016 family) is a friction note: the guest is not told the note was cut','', 'S4');
 await c.close();}
// E05 double submit
{const {c,p,calls}=await open({batches,delay:1500});await openForm(p);await good(p);await p.getByLabel(/I agree/).first().click();const btn=p.getByLabel('Send request',{exact:true});
 await Promise.all([btn.click(),btn.click({force:true}).catch(()=>{}),btn.dblclick({force:true}).catch(()=>{})]);await p.waitForTimeout(3500);const n=calls.filter(x=>x.name.startsWith('submit')).length;const t=await txt(p);
 R('Q72-E05','J-GU-9 double submit','enquiry form','Rapid repeat taps send exactly one enquiry',`valid form, 3 rapid taps, backend delay 1.5s`,`submit calls=${n}; thank-you shown=${/Thank you/.test(t)}`,n===1?'PASS':'FAIL','','','S2');
 await p.screenshot({path:'evidence/Q72-E05.png'});
 R('Q72-E06','J-GU-1/9 next step','after send','After sending, guest sees what happens next (coach will contact on number given) and can send for another child/class',`read success state`,`text="${t.slice(t.indexOf('Thank'),t.indexOf('Thank')+130).replace(/\n/g,' ')}"; form gone=${!/Send request/.test(t)}; another-enquiry button=${/another|Send another/i.test(t)}`,/another/i.test(t)?'PASS':'FAIL','After success the whole form is replaced; a parent with two children or two classes has no "Send another request" action and must reload','evidence/Q72-E05.png','S4');
 await c.close();}
// E07 offline submit retains values
{const {c,p,calls}=await open({batches,submit:'abort'});await openForm(p);await good(p);await p.getByLabel(/I agree/).first().click();await p.getByLabel('Send request',{exact:true}).click();await p.waitForTimeout(1500);const a=await alerts(p);const v=await p.getByLabel('Child first name').inputValue();
 R('Q72-E07','J-GU-9 offline submit','enquiry form','Offline submit shows a retry message and keeps the typed values',`abort submit`,`alerts=${a.join('|')}; child value kept="${v}"`,a.length&&v==='Aarav'?'PASS':'FAIL');
 await c.unrouteAll();await setup(c,{batches});await p.getByLabel('Send request',{exact:true}).click();await p.waitForTimeout(1500);const t=await txt(p);
 R('Q72-E08','J-GU-9 recovery','enquiry retry','Retry after the connection returns sends the enquiry',`retap send`,`thank you=${/Thank you/.test(t)}`,/Thank you/.test(t)?'PASS':'FAIL');await c.close();}
// E09 server refusal (rate limit) message
{const {c,p}=await open({batches,submit:'null'});await openForm(p);await good(p);await p.getByLabel(/I agree/).first().click();await p.getByLabel('Send request',{exact:true}).click();await p.waitForTimeout(1200);const a=await alerts(p);
 R('Q72-E09','QA-DEF-6330','enquiry refused by server','Server refusal (e.g. inbox full / rate limit) tells the guest a way to reach the coach or to try later',`submit returns 400`,`alerts=${a.join('|')}`,/later|another way|contact/i.test(a.join())?'PASS':'FAIL','Generic "could not be sent, try again later" with no alternative route; linked to QA-DEF-6330 (public inbox flooding)','','S3');await c.close();}
// E10 waitlist wording and full class
{const {c,p}=await open({batches});await openForm(p,'Join the waitlist for Tuesday Club');const t=await txt(p);
 R('Q72-E10','J-GU-1','waitlist','Full class offers Join the waitlist with header naming the class and a way back to choose another class',`tap waitlist`,`header ok=${/Join the waitlist · Tuesday Club/.test(t)}; back=${/Choose another class/.test(t)}`,/Join the waitlist · Tuesday Club/.test(t)&&/Choose another class/.test(t)?'PASS':'FAIL');
 // form keyboard: tab order
 await p.getByLabel('Child first name').focus();const names=[];for(let i=0;i<8;i++){await p.keyboard.press('Tab');names.push(await p.evaluate(()=>(document.activeElement?.getAttribute('aria-label')||document.activeElement?.tagName)));}
 R('Q72-E11','NF keyboard','enquiry form','Tab moves through every field, the consent box and Send in order',`tab x8 from first field`,names.join(' > '),names.some(n=>/agree/i.test(n))&&names.some(n=>/Send request/.test(n))?'PASS':'FAIL');await c.close();}
await b.close();
