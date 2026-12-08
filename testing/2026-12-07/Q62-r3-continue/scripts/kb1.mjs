// keyboard-only: remind families (class-reminders-X-020)
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Tue, 8 Dec'); await page.evaluate(()=>{document.activeElement?.blur(); window.scrollTo(0,0);}); await page.mouse.click(5,5);
 const r=await H.tabTo(page,/^Remind families about Sunrise Under-10 at 16:00/,120); log('tab to Remind: ok='+r.ok+' presses='+r.n+' focus='+JSON.stringify(r.f)); log('order: '+r.seen.join(' > '));
 await page.keyboard.press('Enter'); await page.waitForTimeout(3500);
 log('after Enter: '+(await L.text(page,6000)).split('\n').filter(l=>/remind|Reminder|sent|families|could not|already|Send/i.test(l)).slice(0,10).join(' | '));
 log('focus after: '+JSON.stringify(await H.focusInfo(page))); log(ev.join('\n'));
 await L.shot(page,'class-reminders-X-020','01-after-keyboard-remind');
}
