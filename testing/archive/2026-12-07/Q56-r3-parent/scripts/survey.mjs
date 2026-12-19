export default async function({parent:page,L,log}){
  for(const t of ['Parent Week','Parent Together','Parent Explore']){
    await page.getByRole('tab',{name:t,exact:true}).click(); await page.waitForTimeout(2500);
    log('=== '+t+'\n'+(await L.text(page,3500)).split('\n').slice(0,90).join(' / ')); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'survey',t.replace(/ /g,'-'));
  }
}
