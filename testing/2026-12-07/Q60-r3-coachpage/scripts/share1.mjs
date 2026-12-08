import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  const P='coach-plus-class-share-';
  await page.addInitScript(()=>{ window.__opened=[]; window.open=(u,...a)=>{window.__opened.push(String(u));return null;}; });
  await openAtt(page,L);
  await page.evaluate(()=>{ window.__opened=[]; window.open=(u)=>{window.__opened.push(String(u));return null;}; });
  const box=page.getByLabel('Class update text',{exact:true}); const prev=page.getByRole('button',{name:'Preview update',exact:true});
  for(const [lab,t] of [['plain','Bring an apron next class.'],['hindi','कक्षा में मिट्टी का काम 🎨']]){
    await box.fill(t); await prev.click(); await page.waitForTimeout(400);
    const btns=await page.getByTestId('update-preview').getByRole('button').count(); const pv=await page.getByLabel('Update preview text').innerText();
    log(lab+' preview buttons='+btns+' preview==text '+(pv===t)+' note: '+(await page.getByTestId('update-preview').innerText()).replace(/\n/g,' | '));
    await page.getByTestId('update-preview').scrollIntoViewIfNeeded(); await L.shot(page,P+(lab==='plain'?'SC-037':'SC-039'),'20-preview-no-whatsapp-'+lab);
    log(lab+' window.open calls='+(await page.evaluate(()=>window.__opened.length)));
  }
  // popup blocked
  await page.evaluate(()=>{ window.open=()=>null; });
  // spotlight tap
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(3000);
  const row=page.getByText('Spotlight today').locator('xpath=following::*[@role="button"][1]'); log('spot row: '+(await row.innerText().catch(()=>'none')).replace(/\n/g,' '));
  const box2=await row.boundingBox().catch(()=>null); log('spot row box '+JSON.stringify(box2));
  await row.click(); await page.waitForTimeout(2500); log('after tap: '+(await L.text(page,500)).replace(/\n+/g,' | ').slice(0,260)); await L.shot(page,'M2-18-SC-009','01-tap-opens-feedback');
}
