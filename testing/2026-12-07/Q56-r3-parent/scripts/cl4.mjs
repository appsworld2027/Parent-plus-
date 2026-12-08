export default async function({pages,L,log,signIn}){
  const page=pages.coach2; await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200); await page.getByRole('button',{name:'Child cards',exact:true}).click(); await page.waitForTimeout(7000);
  const t=await L.text(page,3000); log(t.replace(/\n+/g,' / ').slice(0,600)); await L.shot(page,'child-card-CP9.1-B','01-no-children');
}
