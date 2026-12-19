import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  let dialogs=0; page.on('dialog',d=>{ dialogs++; d.dismiss().catch(()=>{}); });
  await H.freshPost(page); const ta=()=>page.getByLabel('Observation text');
  await page.getByLabel('Feedback batch').selectOption({label:'Q58 Clay Juniors'}); await page.waitForTimeout(800); await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(400); await page.getByText('Ria Q58 Test',{exact:true}).first().click();
  const evil=`<script>alert(1)</script> <img src=x onerror=alert(2)> ' OR 1=1 -- =1+1 `+'Z'.repeat(5000);
  await ta().fill(evil); await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(4000);
  const t=await H.text(page,60000); log('saved: '+/Recorded/.test(t)+' ; script tag shown as text: '+t.includes('<script>alert(1)</script>')+' ; img tag text: '+t.includes('<img src=x onerror=alert(2)>')+' ; dialogs fired='+dialogs+' ; injected img elements='+await page.locator('img[src="x"]').count());
  await H.shotAt(page,'coach-v3-post-contract-Q7-005','01-xss-post-text','<script>'); 
  // students: add with xss name
  await H.students(page); await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(700);
  await page.getByLabel('Student name',{exact:true}).fill('<img src=x onerror=alert(3)>Kid Test'); await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(3000);
  const t2=await H.text(page,9000); log('student xss: shown as text='+t2.includes('<img src=x onerror=alert(3)>Kid Test')+' dialogs='+dialogs+' imgs='+await page.locator('img[src="x"]').count()+' ; msgs='+t2.split('\n').filter(l=>/saved|could not|Enter/i.test(l)).slice(0,2).join('|')); await H.shotAt(page,'coach-v3-students-parity-Q7-005','01-xss-student-name','Kid Test');
  // long name boundaries
  await page.getByRole('button',{name:'Add a student',exact:true}).click().catch(()=>{}); await page.waitForTimeout(500);
  const nm=page.getByLabel('Student name',{exact:true}); await nm.fill('N'.repeat(101)); log('101-char name field len='+(await nm.inputValue()).length); await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(2500); log('101 save: '+(await H.text(page,9000)).split('\n').filter(l=>/saved|up to 100|Enter|could not/i.test(l)).slice(0,2).join('|')); await H.shot(page,'coach-v3-screens-Q7-002','01-101-name');
}
