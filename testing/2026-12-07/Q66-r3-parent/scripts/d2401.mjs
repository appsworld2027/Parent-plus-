// QA-DEF-2401: same coach in two tabs, Quick start "Clay Twins" 17:00 with the same names, Create in both.
export default async function({page,ctx,L,log,signIn}){
  const ID='QA-DEF-2401';
  const p2=await ctx.newPage(); await signIn(p2);
  for(const p of [page,p2]){
    await p.getByLabel('Class name',{exact:true}).fill('Clay Twins');
    await p.getByLabel('Start time today (24-hour)',{exact:true}).fill('17:00');
    await p.getByLabel('First names, one per line',{exact:true}).fill('Ria Test\nAarav Test\nKiara Test');
  }
  await L.shot(page,ID,'01-tab1-filled'); await L.shot(p2,ID,'01-tab2-filled');
  await Promise.all([page.getByRole('button',{name:'Create my class',exact:true}).click(), p2.getByRole('button',{name:'Create my class',exact:true}).click()]);
  await page.waitForTimeout(9000);
  for(const [i,p] of [[1,page],[2,p2]]){ await L.shot(p,ID,`02-tab${i}-after`); log(`TAB${i}: `+(await L.text(p,1800)).split('\n').filter(l=>/class|exists|created|saved|could not|Clay Twins|student/i.test(l)).slice(0,10).join(' | ')); }
}
