// tour tabs of the signed-in role; q.id for screenshot prefix
export default async function({page,L,log,q}){
  const id=q.get('id')||'tour'; await page.waitForTimeout(6000);
  for(const tab of ['Today','Schedule','Post','Students','Fees']){
    const t=page.getByRole('tab',{name:tab,exact:true}); if(!(await t.count())){ log('=== TAB '+tab+': NOT PRESENT'); continue; }
    await t.click(); await page.waitForTimeout(5000);
    const b=page.getByRole('button',{name:/^Back to/}); 
    log('=== TAB '+tab+': '+(await L.text(page,2200)).replace(/\n/g,' | ')); log('BUTTONS: '+JSON.stringify((await L.buttons(page)).slice(0,60))); await L.shot(page,id,'tab-'+tab);
  }
}
