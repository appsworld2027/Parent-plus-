export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Dismiss',exact:true}).first().click({timeout:1500}).catch(()=>{});
 log('A '+await H.addClass(page,{date:'2026-12-08',start:'16:00',end:'17:00',room:'Studio A',instr:'Override Instructor Test'}));
 log('B(CP11.3-B) '+await H.addClass(page,{date:'2026-12-08',start:'16:30',end:'17:30',batch:'Saturday U12',room:'Studio A'}));
 await H.shots(page,['schedule-changes-CP11.3-B'],'R01-overlap-save');
 log('N(past) '+await H.addClass(page,{date:'2026-12-01',start:'16:00',end:'17:00'}));
 await H.shots(page,['schedule-changes-CP11.3-N'],'R01-past-date');
 await H.day(page,'Tue, 8 Dec'); log(await H.body(page,8,50));
 log(JSON.stringify((await H.controls(page)).filter(x=>/Cancel|Edit|Remind|Attend/.test(x))));
}
