export default async function({coach:page,L,log}){
  await page.getByRole('button',{name:'Child cards',exact:true}).click(); await page.waitForTimeout(3500); const t=await L.text(page,5000); log(t.replace(/\n+/g,' / ').slice(0,1500)); log(JSON.stringify((await L.buttons(page)).slice(3,40))); await L.shot(page,'child-card-CP9.1','01-list');
}
