export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Hall closed (fictional Q63)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(3500);
 log((await H.body(page,4,40)));
 await H.openBatch(page,'Sunrise Under-10'); log((await L.text(page,12000)).split('\n').join(' | ').slice(0,6000));
}
