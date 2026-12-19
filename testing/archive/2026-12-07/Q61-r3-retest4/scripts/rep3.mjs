export default async function({page,L,log,q}){
  const id='repeating-classes-SC-010';
  await page.getByRole('button',{name:'Monday',exact:true}).click(); await page.getByLabel('Start time',{exact:true}).fill('17:00'); await page.getByLabel('End time',{exact:true}).fill('18:00');
  await page.getByLabel('Starting from',{exact:true}).fill('2026-12-21'); await page.getByLabel('Generate up to',{exact:true}).fill('2026-12-21');
  await page.getByRole('button',{name:'Preview dates',exact:true}).click(); await page.waitForTimeout(4000);
  const t=await L.text(page,6000); log('PREVIEW: '+t.slice(t.indexOf('Preview dates')).split('\n').slice(0,25).join(' | ')); log('buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Create|Preview|Close|Generate|Confirm/.test(b))));
  await page.getByRole('button',{name:'Preview dates',exact:true}).scrollIntoViewIfNeeded(); await L.shotFull(page,id,'06-all-dates-skipped-empty-no-create');
}
