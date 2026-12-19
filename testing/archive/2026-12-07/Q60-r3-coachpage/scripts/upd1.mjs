import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  await openAtt(page,L); const P='coach-plus-class-share-';
  const box=page.getByLabel('Class update text',{exact:true}), prev=page.getByRole('button',{name:'Preview update',exact:true});
  const probe=async(label,txt,ids,step)=>{ await box.fill(txt); await page.waitForTimeout(300);
    const alerts=(await page.locator('[role=alert]').allInnerTexts()).filter(x=>!/private note/.test(x)).join(' / ');
    const dis=await prev.isDisabled(); let shown=0, pv='';
    if(!dis){ await prev.click(); await page.waitForTimeout(300); shown=await page.getByTestId('update-preview').count(); pv=shown?(await page.getByLabel('Update preview text').innerText()):''; }
    log(`${label}: len=${txt.length} previewDisabled=${dis} alert="${alerts}" previewShown=${shown} previewEqual=${pv===txt}`);
    await box.scrollIntoViewIfNeeded(); for(const id of ids) await L.shot(page,P+id,step); return {dis,alerts,shown,pv}; };
  await probe('valid-apron','Test announcement: bring an apron',['SC-027','X-005','X-004'],'01-valid-preview');
  log('share-btn count: '+await page.getByRole('button',{name:/share/i}).count()+' whatsapp text: '+await page.getByText(/WhatsApp/).count());
  // SC-028 edit after preview
  await box.fill('Test announcement: bring an apron today'); await page.waitForTimeout(300); log('SC-028 preview after edit='+await page.getByTestId('update-preview').count()); await L.shot(page,P+'SC-028','01-edit-after-preview-hides');
  await probe('empty','',['SC-029','X-004','SC-030'],'02-empty');
  await box.fill('x'); await box.fill(''); await page.waitForTimeout(300); log('after touched-empty alert: '+(await page.locator('[role=alert]').allInnerTexts()).join('/')); await L.shot(page,P+'SC-029','03-empty-after-typing');
  await probe('one-char','a',['SC-029','X-004'],'04-one-char');
  await probe('500','a'.repeat(500),['SC-029','X-004'],'05-500');
  await probe('501','a'.repeat(501),['SC-029','X-004'],'06-501');
  await probe('spaces','     ',['SC-030','SC-042'],'07-spaces');
  await probe('hindi','आरव शर्मा',['X-005','SC-039'],'08-hindi');
  await probe('zoe',"Zoë O'Neil-D’Souza",['X-005'],'09-zoe');
  await probe('uni-mix','कक्षा अच्छी रही 🎉 வணக்கம்',['SC-039'],'10-unicode-emoji');
  await probe('li-blocked','Li did great',['SC-047'],'11-li-blocked');
  await probe('lily-ok','Lily did great',['SC-047'],'12-lily-ok');
  await probe('ria-blocked','Ria did great',['SC-047'],'13-ria');
  await probe('phone','Call 9876543210 for fees',['SC-042'],'14-phone');
  await probe('braces','Bring {item} today',['SC-042'],'15-braces');
}
