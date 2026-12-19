export default async function({page,L,log,q}){
  await page.getByRole('button',{name:'Back to Post'}).click().catch(()=>{}); await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(4000);
  const t=await L.text(page,6000); const i=t.indexOf('Needs you'); log(t.slice(i,i+900));
  await page.getByText('Needs you',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,q.get('id')||'needs','needs-you');
}
