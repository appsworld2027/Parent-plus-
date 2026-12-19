export default async function({page,L,log}){
  const ID='QA-DEF-2601';
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(3000);
  const c17=page.getByText('17:00–18:00',{exact:false}).first(); await c17.scrollIntoViewIfNeeded(); await L.shot(page,ID,'08-schedule-today-status'); const t=await L.text(page,3000); log('at '+new Date().toISOString()+': '+t.slice(t.indexOf('17:00–18:00'),t.indexOf('17:00–18:00')+200).replace(/\n/g,' | '));
}
