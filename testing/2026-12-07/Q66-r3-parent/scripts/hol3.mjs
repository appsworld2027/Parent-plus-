export default async function({page,L,log,q}){
  const id='repeating-classes-SC-010';
  await page.getByRole('button',{name:'Mon, 14 Dec',exact:true}).click(); await page.waitForTimeout(2000);
  const mk=page.getByRole('button',{name:'Mark this day as a holiday',exact:true}); if(!(await mk.count())){ await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(1500); }
  await page.getByLabel(/Note to families/).fill('Fictional note: studio closed for the holiday.'); await page.getByRole('button',{name:'Mark this day as a holiday',exact:true}).click(); await page.waitForTimeout(1200);
  log('DIALOG: '+(await L.text(page,6000)).split('\n').filter(l=>/Mark this day|cancel|Cancel|Keep|tell|family|families/i.test(l)).join(' | ')); await L.shot(page,id,'04-holiday-confirm-dialog');
  await page.getByRole('button',{name:'Cancel classes',exact:true}).click(); await page.waitForTimeout(6000);
  log('AFTER: '+(await L.text(page,6000)).split('\n').filter(l=>/cancel|Cancel|told|notice|families|holiday|Send/i.test(l)).join(' | ')); await L.shot(page,id,'05-after-holiday-cancel');
}
