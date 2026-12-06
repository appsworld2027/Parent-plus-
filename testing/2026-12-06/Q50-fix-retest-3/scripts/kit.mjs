export default async function({page,L,log}){
  await page.getByRole('button',{name:/Open attendance for Clay Juniors at 16:0/}).click(); await page.waitForTimeout(4000);
  const ta=page.getByLabel('Class update text'); const prev=page.getByRole('button',{name:'Preview update'});
  const state=async(tag)=>{ const t=await L.text(page,6000); const i=t.indexOf('Class update for the group'); const dis=await prev.getAttribute('aria-disabled'); log(`3602 [${tag}] preview aria-disabled=${dis} :: `+t.slice(i,i+520).replace(/\n/g,' | ')); };
  for(const [tag,v] of [['empty',''],['spaces','     '],['template','Bring {item} on {day}.'],['phone','Call 98765 43210 today'],['good','We shaped small clay bowls today.']]){
    await ta.fill(v); await page.waitForTimeout(500); await prev.click({force:true}).catch(()=>{}); await page.waitForTimeout(1500);
    await state(tag); await L.shot(page,'QA-DEF-3602','x-'+tag);
  }
}
