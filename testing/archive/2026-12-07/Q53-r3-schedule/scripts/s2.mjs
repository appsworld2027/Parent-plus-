export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const out=async()=>(await L.text(page,12000)).split('\n').filter(l=>/holiday|Holiday|saved|Saved|cancel|Cancelled|could not|valid|date/i.test(l)).slice(0,10).join(' | ');
 await page.getByLabel('Holiday date').fill('2026-12-10'); await page.getByLabel('Holiday name').fill('Fictional Q53 Day'); await page.getByRole('button',{name:'Add holiday'}).click(); await page.waitForTimeout(3500);
 log('ADD: '+await out()); await page.getByText('Your holidays').scrollIntoViewIfNeeded(); await H.shots(page,['schedule-changes-X-006','holiday-calendar-X-005'],'02-holiday-added');
 log(ev.filter(e=>/REQ|DONE/.test(e)&&!/safety/.test(e)).map(e=>e.slice(0,220)).join('\n'));
 await H.day(page,'Thu, 10 Dec'); log('10 Dec: '+(await H.body(page,22,40))); await H.shots(page,['holiday-calendar-X-023'],'01-schedule-on-holiday');
}
