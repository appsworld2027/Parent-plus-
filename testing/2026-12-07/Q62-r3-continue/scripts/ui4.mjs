export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ids=['cancel-reason-X-018'];
 await H.day(page,'Sat, 12 Dec'); await page.getByRole('button',{name:'Cancel class Saturday U12 at 10:00'}).click(); await page.waitForTimeout(800);
 log('PANEL: '+(await H.body(page,24,45))); await H.shots(page,ids,'02-cancel-panel-one-child');
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Hall closed (fictional Q62)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(6000);
 log('CANCELLED-1: '+(await H.body(page,24,50))); await H.shots(page,ids,'03-cancelled-one-family');
 log('buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/notice|Restore/.test(b))));
}
