export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles');
  const em=page.getByLabel('Assistant email',{exact:true}); const days=page.getByLabel('Access days',{exact:true}); const bt=page.getByLabel('Batch Q52 Clay Juniors',{exact:true}).nth(1); const add=page.getByRole('button',{name:'Add assistant',exact:true});
  const msg=async()=>{ await page.waitForTimeout(2500); const t=await L.text(page,2500); const i=t.search(/Assistants/); return sw(t.slice(i,i+520)); };
  out('days-default',await days.inputValue());
  // validations
  await em.fill('not-an-email'); if(!(await bt.isChecked())) await bt.click(); await days.fill('30'); await add.click(); out('st-bad-email',await msg()); await L.cshot(page,'st-bad-email');
  await em.fill(L.emailFor('staff')); await bt.click(); /*uncheck*/ await add.click(); out('st-no-batch',await msg()); await L.cshot(page,'st-no-batch');
  await bt.click(); await days.fill('0'); await add.click(); out('st-days-0',await msg()); await L.cshot(page,'st-days-0');
  await days.fill('366'); await add.click(); out('st-days-366',await msg());
  await em.fill('qa-r3-q52-unknownperson@example.test'); await days.fill('30'); await add.click(); out('st-unknown-email',await msg()); await L.cshot(page,'st-unknown');
  await em.fill(L.emailFor('coach')); await add.click(); out('st-owner-email',await msg());
  // valid 1 day (boundary) to staff
  await em.fill(L.emailFor('staff')); await days.fill('365'); await add.click(); out('st-365-valid',await msg()); await L.cshot(page,'st-added');
  await em.fill(L.emailFor('staff')); await days.fill('30'); await add.click(); out('st-second-active-grant',await msg());
  out('btns',(await L.btns(page)).join(' / ').slice(0,500));
}
