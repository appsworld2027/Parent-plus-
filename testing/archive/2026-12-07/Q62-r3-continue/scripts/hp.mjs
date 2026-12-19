export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; await H.sched(page); await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(2500);
 log((await L.text(page,6000)).split('\n').slice(8,60).join(' | ')); log(JSON.stringify(await H.controls(page))); }
