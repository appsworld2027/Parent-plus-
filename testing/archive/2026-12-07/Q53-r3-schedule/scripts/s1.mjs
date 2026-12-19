export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 // class for holiday 10 Dec and past class today
 log('add 10 Dec: '+await H.addClass(page,{date:'2026-12-10',start:'16:00',end:'17:00',room:'Studio A'}));
 log('add today past: '+await H.addClass(page,{date:'2026-12-07',start:'15:00',end:'16:00',room:'Studio A'}));
 // cancel Saturday U12 on 8 Dec
 await H.day(page,'Tue, 8 Dec'); await page.getByRole('button',{name:'Cancel class Saturday U12 at 18:00'}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Venue closed (fictional Q53)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(3000);
 log('cancelled Sat: '+(await L.lines(page,/Cancelled|have not been told/)).join(' | '));
 // instructor override on Sunrise 8 Dec
 await page.getByRole('button',{name:'Edit class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(1500);
 await page.getByLabel(/Instructor for this class/).fill('Override Instructor Test'); await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3500);
 await H.day(page,'Tue, 8 Dec'); log('after override: '+(await L.lines(page,/Instructor:/)).join(' | ')); await H.shots(page,['class-instructor-X-010'],'01-override-saved');
 // holiday 10 Dec
 await H.sched(page); await page.getByRole('button',{name:'Holidays'}).click(); await page.waitForTimeout(1200);
 log(JSON.stringify(await H.controls(page)).slice(0,600));
 log(ev.filter(e=>/REQ/.test(e)&&!/safety/.test(e)).map(e=>e.slice(0,200)).join('\n'));
}
