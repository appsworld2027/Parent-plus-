export default async function({page,L,log}){
  const id='core-parent-workspace-X-002';
  await page.getByLabel('Reminder',{exact:true}).fill('Q61 pack clay apron (fictional)'); await page.getByRole('button',{name:'Save family record',exact:true}).click(); await page.waitForTimeout(5000);
  const t=await L.text(page,9000); log('after save: '+t.split('\n').filter(l=>/Q61 pack|Open to-dos|could not|saved/i.test(l)).join(' | ')); log('Open to-dos tile: '+t.split('\n').slice(t.split('\n').indexOf('Open to-dos')-2,t.split('\n').indexOf('Open to-dos')+3).join(' ')); await L.shotFull(page,id,'04-parent-todo-saved');
}
