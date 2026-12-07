export default async function({page,L,log}){
  for(const n of ['Parent Home','Parent Together','Parent Explore','Parent Week']){
    await page.getByRole('tab',{name:n,exact:true}).click(); await page.waitForTimeout(5000); const t=await L.text(page,3000); log('## '+n+': '+t.replace(/\n/g,' | ').slice(0,1100)); if(n==='Parent Home') await L.shot(page,'setup','parent-home');
  }
}
