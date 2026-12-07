export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.addClass(page,{date:'2026-12-10',start:'16:00',end:'17:00',room:'Studio A'});
 await H.sched(page); await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(1200);
 log(JSON.stringify((await H.controls(page)).filter(x=>/holiday|date|name|Note|Add|Mark/i.test(x))));
}
