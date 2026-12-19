export default async function({page,L,log,q}){
  const id='FIX-404'; await page.getByRole('button',{name:'Ria Q65 Test',exact:true}).click().catch(e=>log('pick '+e.message.slice(0,60))); await page.waitForTimeout(500);
  await page.getByLabel('Observation text',{exact:true}).fill(q.get('text')); await page.waitForTimeout(500);
  log('before save buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Save|Review|share|draft|Discard/i.test(b))));
  await page.getByRole('button',{name:'Save',exact:true}).click(); await page.waitForTimeout(5000);
  const t=await L.text(page,6000); log('after save lines: '+t.split('\n').filter(l=>/saved|Saved|recorded|Review and share|draft|revision/i.test(l)).slice(0,8).join(' | '));
  log('buttons after save: '+JSON.stringify((await L.buttons(page)).filter(b=>/Save|Review|share|draft|Discard/i.test(b))));
  const rb=page.getByRole('button',{name:/Review and share to Parent/}); if(await rb.count()) await rb.first().scrollIntoViewIfNeeded(); await L.shot(page,id,q.get('tag')+'-after-save');
}
