export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.addClass(page,{date:'2026-12-07',start:'10:00',end:'11:00'});
 await H.day(page,'Mon, 7 Dec'); log((await H.body(page,10,40)));
 await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 12:00'}).click(); await page.waitForTimeout(1500); log(await H.body(page,4,30)); log(JSON.stringify((await H.controls(page)).slice(3,30)));
}
