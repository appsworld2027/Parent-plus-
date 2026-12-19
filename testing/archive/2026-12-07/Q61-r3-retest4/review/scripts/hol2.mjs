export default async function({page,L,log,q}){
  const id='repeating-classes-SC-010';
  await page.getByLabel('Holiday date',{exact:true}).fill('2026-12-21'); await page.getByLabel('Holiday name',{exact:true}).fill('Fictional winter break day');
  await page.getByRole('button',{name:'Add holiday',exact:true}).click(); await page.waitForTimeout(4000);
  log('AFTER Add holiday: '+(await L.text(page,6000)).split('\n').filter(l=>/holiday|Holiday|saved|cancel/i.test(l)).join(' | ')); await L.shotFull(page,id,'02-days-off-saved-nothing-cancelled');
  // check class on 21 Dec still scheduled
  await page.getByRole('button',{name:'Mon, 21 Dec',exact:true}).click().catch(()=>{}); await page.waitForTimeout(2500);
  log('21 Dec day: '+(await L.text(page,6000)).split('\n').filter(l=>/Clay Juniors|Scheduled|cancelled|Cancelled|No classes/.test(l)).slice(0,8).join(' | ')); await L.shot(page,id,'03-21-dec-class-still-scheduled');
}
