export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/(send|post|announce|notify)/);
 await H.day(page,'Thu, 10 Dec'); await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Rain (fictional Q62)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(8000);
 await page.getByRole('button',{name:/^Send notice to/}).click(); await page.waitForTimeout(15000);
 log('AFTER NOTICE: '+(await L.text(page,6000)).split('\n').filter(l=>/notice|famil|Notified|sent|told/i.test(l)).join(' | ')); await L.shot(page,'cancel-reason-X-018','04-notice-3-families'); log(ev.join('\n'));
}
