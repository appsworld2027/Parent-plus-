export default async function({page,L,log,q}){
  const id=q.get('id')||'phome'; const tag=q.get('tag')||'x';
  await page.getByRole('tab',{name:/Parent Home|Home/}).first().click().catch(()=>{}); await page.waitForTimeout(1500);
  const rf=page.getByRole('button',{name:'Refresh family records'}); if(await rf.count()){ await rf.click(); await page.waitForTimeout(5000); }
  const t=await L.text(page,9000); log(t);
  log('HEADINGS: '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter(e=>e.offsetParent).map(e=>(e.tagName+(e.getAttribute('aria-level')?'/'+e.getAttribute('aria-level'):''))+': '+e.innerText.trim().slice(0,50)))));
  await L.shotFull(page,id,'01-parent-home-'+tag);
}
