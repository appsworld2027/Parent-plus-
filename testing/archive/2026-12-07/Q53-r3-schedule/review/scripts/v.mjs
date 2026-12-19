export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const v=page.getByLabel('Venue',{exact:true});
 await page.getByRole('button',{name:'Save venue note'}).click(); await page.waitForTimeout(2500);
 log('201: '+(await L.text(page,20000)).split('\n').filter(l=>/200 char|saved|Venue note|could not/i.test(l)).join(' | '));
 await H.shots(page,['venue-reschedule-history-SC-002'],'R01-201');
 await v.fill('Fictional hall Q53R '+'v'.repeat(20)); await page.getByLabel('Rent or booking note',{exact:true}).fill('r'.repeat(300));
 await page.getByRole('button',{name:'Save venue note'}).click(); await page.waitForTimeout(2500);
 log('ok: '+(await L.text(page,20000)).split('\n').filter(l=>/200 char|saved|Venue note|could not|300/i.test(l)).join(' | '));
 await H.shots(page,['venue-reschedule-history-SC-002'],'R02-saved');
 // announcement 500 chars
 const a=page.getByLabel('Announcement text',{exact:true}); await a.scrollIntoViewIfNeeded(); await a.fill('a'.repeat(501));
 log(JSON.stringify((await H.controls(page)).filter(x=>/Send|announce|famil/i.test(x))));
 log((await L.text(page,20000)).split('\n').filter(l=>/families will be told|connected guardian|characters/i.test(l)).join(' | '));
}
