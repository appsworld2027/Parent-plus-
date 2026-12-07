import fs from 'node:fs';
export default async function({L,log,newCtx}){
  const url=fs.readFileSync(L.CR+'pageurl.txt','utf8').trim(); const {browser,page}=await newCtx({size:[390,844]}); page.setDefaultTimeout(30000);
  let dialogs=0; page.on('dialog',async d=>{dialogs++; await d.dismiss();});
  const fresh=async()=>{ await page.goto(url,{waitUntil:'domcontentloaded'}); await page.getByRole('button',{name:'Ask for a trial in q59 Trials Batch',exact:true}).click(); await page.getByLabel('Child first name',{exact:true}).waitFor(); };
  const fill=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
  const sub=async(tag,{child='q59 Visitor Kid',age='6',parent='Meera',phone='9000059040',note=''},shot)=>{
    await fresh(); await fill('Child first name',child); await fill('Child age',age); await fill('Your first name',parent); await fill('Your phone number',phone); await fill('Note for the coach',note);
    const pv=await page.getByLabel('Your first name',{exact:true}).inputValue(); await page.getByRole('button',{name:'Send request',exact:true}).click(); await page.waitForTimeout(3500);
    const al=(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ').slice(0,120)); const sent=al.some(a=>/Thank you/.test(a));
    log(`${tag} => sent=${sent} parentLen=${[...pv].length} ${sent?'':JSON.stringify(al)}`); if(shot){ await L.shot(page,shot[0],shot[1]); } return sent; };
  // parent name
  await sub('pn-empty',{parent:''},['coach-plus-trial-waitlist-X-003','01-empty-parent-name']);
  await sub('pn-spaces',{parent:'     '},['coach-plus-trial-waitlist-X-003','02-spaces-parent-name']);
  await sub('pn-1',{parent:'a',child:'q59 PN1'},['coach-plus-trial-waitlist-X-004','01-parent-name-1']);
  await sub('pn-40',{parent:'a'.repeat(40),child:'q59 PN40'},null);
  await sub('pn-100',{parent:'a'.repeat(100),child:'q59 PN100'},['coach-plus-trial-waitlist-X-004','02-parent-name-100']);
  await sub('pn-101',{parent:'a'.repeat(101),child:'q59 PN101'},['coach-plus-trial-waitlist-X-004','03-parent-name-101']);
  for(const [i,n] of ['Test Child','आरव शर्मा',"Zoë O'Neil-D’Souza",' Meera '].entries()) await sub('pn-valid'+i,{parent:n,child:'q59 PNV'+i},i==3?['coach-plus-trial-waitlist-X-005','01-valid-parent-names']:null);
  // phone
  for(const p of ['0000000001','+91abcde','','00000 00001','abcdefghij']) await sub('ph-invalid '+JSON.stringify(p),{phone:p,child:'q59 PhI'},null);
  await sub('ph-invalid-last',{phone:'+91abcde',child:'q59 PhI'},['coach-plus-trial-waitlist-X-007','01-invalid-phone']);
  for(const p of ['+10000000','+100000000000000','+1000000','+1000000000000000']) await sub('ph-boundary '+p,{phone:p,child:'q59 PhB'},null);
  await sub('ph-boundary-last',{phone:'+1000000',child:'q59 PhB'},['coach-plus-trial-waitlist-X-008','01-phone-7-digits']);
  for(const p of ['+910000000001','+91 90000 59041','9000059042']) await sub('ph-valid '+p,{phone:p,child:'q59 PhV'},null);
  // security probes
  for(const [i,p] of ['<script>alert(1)</script>',"Robert'); DROP TABLE students;--",'<img src=x onerror=alert(1)>','=1+1'].entries()){ await sub('probe-parent '+i,{parent:p,child:'q59 Probe'+i},null); await sub('probe-phone '+i,{phone:p,child:'q59 ProbeP'+i},null); }
  log('dialogs '+dialogs); await browser.close();
}
