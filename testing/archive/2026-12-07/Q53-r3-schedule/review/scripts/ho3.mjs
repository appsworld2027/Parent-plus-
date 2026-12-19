export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(3500);
 log((await L.text(page,3000)).split('\n').filter(l=>/holiday|cancel|famil/i.test(l)).slice(0,6).join(' | '));
 await H.day(page,'Thu, 10 Dec'); log((await L.text(page,3000)).split('\n').filter(l=>/Cancel|Holiday|Scheduled/i.test(l)).slice(0,5).join(' | '));
 await H.shots(page,['schedule-changes-X-006'],'R02-holiday-10dec');
 // venue + announcement
 await H.openBatch(page,'Sunrise Under-10');
 const v=page.getByLabel('Venue',{exact:true}); await v.scrollIntoViewIfNeeded();
 await v.fill('v'.repeat(201)); log(JSON.stringify((await H.controls(page)).filter(x=>/Save|venue/i.test(x))));
}
