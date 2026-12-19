export default async function({page,L,log,q}){
  const id='core-feedback-observations-X-002';
  await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).scrollIntoViewIfNeeded(); await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click();
  // untick Kiara (not connected) is not needed; share all
  const t0=Date.now(); await page.getByRole('button',{name:'Share approved feedback to Parent'}).click();
  for(let i=0;i<30;i++){ await page.waitForTimeout(1000); const t=await L.text(page,8000); if(/shared|Shared|held|could not/i.test(t.split('Share to Parent')[0]+t)) {} if(i>3) break; }
  const t=await L.text(page,8000); log('after share ('+(Date.now()-t0)+' ms): '+t.split('\n').filter(l=>/shared|held|Shared|could not|Delivered|connected|Unconnected|✓/i.test(l)).slice(0,10).join(' | ')); await L.shot(page,id,'04-shared');
}
