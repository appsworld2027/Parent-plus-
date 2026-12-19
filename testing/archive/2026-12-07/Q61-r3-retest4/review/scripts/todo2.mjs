export default async function({page,L,log}){
  const id='core-parent-workspace-X-002';
  log('form fields: '+JSON.stringify(await page.locator('input,textarea,select').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.tagName)))));
  const inp=page.locator('input:visible,textarea:visible').first(); await inp.fill('Q61 pack clay apron (fictional)');
  await page.getByRole('button',{name:'Save family record',exact:true}).click(); await page.waitForTimeout(5000);
  const t=await L.text(page,9000); log('after save: '+t.split('\n').filter(l=>/Q61 pack|saved|Saved|to-do|Open to-dos|could/i.test(l)).join(' | ')); await L.shotFull(page,id,'04-parent-todo-saved');
}
