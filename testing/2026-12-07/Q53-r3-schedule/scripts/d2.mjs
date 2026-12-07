export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach2dev.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Tue, 8 Dec'); log('card before: '+(await L.lines(page,/Reminder|reminder|Families|told/)).join(' | '));
 await page.getByRole('button',{name:'Remind families about Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(3500);
 log('after tap on 2nd device: '+(await L.lines(page,/Reminder|reminder|Families|told|already|could not/i)).join(' | ')); await H.shots(page,['class-reminders-X-006'],'03-second-device-tap-again');
 log(ev.filter(e=>/REQ|DONE/.test(e)&&!/safety/.test(e)).map(e=>e.slice(0,220)).join('\n'));
}
