export default async function({coach,parent,L,log,q}){
  const id='FIX-409'; const TXT='Rolled a smooth ball today (fictional Q66 draft note).';
  const pview=async(tag)=>{ await parent.reload({waitUntil:'networkidle'}); await parent.waitForTimeout(5000); const t=await L.text(parent,6000); const has=t.includes('smooth ball'); log('PARENT '+tag+': shows note text='+has+'; coach-updates block: '+t.split('\n').slice(8,16).join(' | ')); return has; };
  await L.shot(coach,id,'01-coach-recorded-not-shared');
  await pview('RECORDED but NOT shared'); await L.shot(parent,id,'03-parent-home-recorded-not-shared');
  const rb=coach.getByRole('button',{name:'Review and share to Parent'}); await rb.scrollIntoViewIfNeeded(); await rb.click();
  for(let i=0;i<40;i++){ await coach.waitForTimeout(1000); const t=await L.text(coach,6000); if(/I reviewed the feedback/.test(t)) break; }
  const cb=coach.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}); await cb.scrollIntoViewIfNeeded(); await cb.click();
  await L.shot(coach,id,'04-coach-review-open');
  await coach.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await coach.waitForTimeout(8000);
  log('COACH after share: '+(await L.text(coach,8000)).split('\n').filter(l=>/shared|held|Shared|could not|Delivered|connected/i.test(l)).slice(0,8).join(' | ')); await L.shot(coach,id,'05-coach-shared');
  const has=await pview('after SHARE'); await parent.getByText('smooth ball',{exact:false}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(parent,id,'06-parent-sees-shared-update');
}
