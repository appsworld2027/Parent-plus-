export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Thu, 10 Dec'); log('10Dec: '+(await L.text(page,3000)).split('\n').filter(l=>/Cancel|Holiday|Scheduled|restore/i.test(l)).slice(0,6).join(' | '));
 await H.addClass(page,{date:'2026-12-07',start:'23:00',end:'23:59',room:'Studio A'});
 await H.day(page,'Mon, 7 Dec'); 
 await page.getByRole('button',{name:'Attendance for Sunrise Under-10 at 23:00'}).click(); await page.waitForTimeout(3000);
 log(JSON.stringify((await H.controls(page)).filter(x=>/Aarav|Kiara|Ria|present|absent|Save|late/i.test(x))));
}
