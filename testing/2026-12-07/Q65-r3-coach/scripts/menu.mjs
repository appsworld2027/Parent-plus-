export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200);
  log(await L.text(page,2500));
  const it=q.get('item'); if(it){ await page.getByText(it,{exact:true}).first().click(); await page.waitForTimeout(2500); log('--- '+it); log(await L.text(page,3500)); log(JSON.stringify(await L.buttons(page))); }
}
