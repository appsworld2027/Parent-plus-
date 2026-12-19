export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const add=async(d,t,c,b)=>{ await page.getByPlaceholder('e.g. 2026-12-12').fill(d); await page.getByPlaceholder('e.g. 16:00').fill(t); await page.getByPlaceholder('Class size').fill(c); await page.getByPlaceholder('Places already taken').fill(b); await page.getByRole('button',{name:'Add make-up class'}).click(); await page.waitForTimeout(2500); };
 await add('2026-12-12','17:00','8','8'); await add('2026-12-13','17:00','8','7');
 const t=await L.text(page,12000); const i=t.indexOf('Make-up requests'); log(t.slice(i,i+700).split('\n').join(' | '));
 const full=page.getByRole('button',{name:/Propose this class to Ria Test: Full/}); log('full btn count '+await full.count()+' disabled='+(await full.first().getAttribute('aria-disabled')));
 await full.first().scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-V4-S-35','makeup-classes-SC-005-V2','makeup-classes-CP11.4-B'],'01-slots-full-and-7of8');
 await page.getByRole('button',{name:/Propose this class to Ria Test: 7 of 8 booked/}).click(); await page.waitForTimeout(3000);
 const t2=await L.text(page,12000); const j=t2.indexOf('Make-up requests'); log('AFTER PROPOSE: '+t2.slice(j,j+600).split('\n').join(' | '));
 await H.shots(page,['makeup-classes-V4-S-35'],'02-proposed');
}
