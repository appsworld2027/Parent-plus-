export default async function({page,L,log,q}){
  const rf=page.getByRole('button',{name:'Refresh Parent requests'}); if(await rf.count()){ await rf.first().click(); await page.waitForTimeout(4000); }
  const t=await L.text(page,7000); log(t.split('\n').filter(l=>/Messages|connected yet|Send message|^Message/.test(l)).join(' | ')); log('message box: '+await page.getByLabel('Message',{exact:true}).count());
}
