export default async function({page,L,log,q}){
  const id=q.get('id')||'FIX-0600'; await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Attendance for Q65 Clay A at 00:30'}).click(); await page.waitForTimeout(4000);
  log((await L.text(page,3500)).replace(/\n/g,' | ').slice(0,1600)); log(JSON.stringify((await L.buttons(page)).slice(0,40))); await L.shot(page,id,'01-attendance-open-'+q.get('who'));
}
