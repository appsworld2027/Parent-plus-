export default async function({coach:page,L,log}){
  await page.waitForTimeout(8000); const t=await L.text(page,6000); log(t.replace(/\n+/g,' / ').slice(0,1800)); log(JSON.stringify((await L.buttons(page)).slice(3,50))); await L.shot(page,'child-card-CP9.1','02-list-loaded');
}
