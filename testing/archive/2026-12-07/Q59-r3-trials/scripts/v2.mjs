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
  let k=100; const ph=()=>'90000591'+String(++k).padStart(2,'0');
  for(const [i,n] of ['Test Child','आरव शर्मा',"Zoë O'Neil-D’Souza",' Meera '].entries()) await sub('pn-valid'+i,{parent:n,child:'q59 PNV'+i,phone:ph()},i==3?['coach-plus-trial-waitlist-X-005','01-valid-parent-names']:null);
  await sub('pn-101-uniq',{parent:'a'.repeat(101),child:'q59 PN101b',phone:ph()},null);
  const pr=['<script>alert(1)</script>',"Robert'); DROP TABLE students;--",'<img src=x onerror=alert(1)>','=1+1'];
  for(const [i,p] of pr.entries()){ await sub('probe-parent '+i,{parent:p,child:'q59 Probe'+i,phone:ph()},i==0?['coach-plus-trial-waitlist-X-006','01-probe-parent-name']:null); }
  // same phone repeatedly: where does the server stop?
  for(let i=0;i<5;i++) await sub('same-phone '+i,{child:'q59 Same'+i,phone:'9000059199'},i==4?['coach-plus-trial-waitlist-X-035','01-same-phone-repeat']:null);
  log('dialogs '+dialogs); await browser.close();
}
