export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/(restore|add_|cancel|remove)/);
 await H.day(page,'Wed, 9 Dec'); await page.evaluate(()=>{document.activeElement?.blur();}); await page.mouse.click(5,5);
 const r=await H.tabTo(page,/^Restore class Sunrise Under-10 at 16:00/,120); log('restore btn via Tab '+r.ok+' n='+r.n+' outline='+r.f?.outline); await page.keyboard.press('Enter'); await page.waitForTimeout(25000);
 log('after restore: '+(await H.body(page,28,50))); log('focus: '+JSON.stringify((await H.focusInfo(page))?.label)); await L.shot(page,'schedule-changes-X-020','01-restored-by-keyboard');
 // holiday by keyboard
 await page.evaluate(()=>{document.activeElement?.blur();}); await page.mouse.click(5,5);
 const h=await H.tabTo(page,/^Holidays$/,120); log('Holidays btn '+h.ok); await page.keyboard.press('Enter'); await page.waitForTimeout(2000);
 const d=await H.tabTo(page,/Holiday date/,10); log('holiday date field via Tab '+d.ok+' '+d.seen.join(' > ')); await page.keyboard.type('2026-12-25');
 await page.keyboard.press('Tab'); log('next: '+(await H.focusInfo(page))?.label); await page.keyboard.type('Christmas (fictional Q62)');
 const a=await H.tabTo(page,/Add holiday/,4); log('Add holiday via Tab '+a.ok+' '+a.seen.join(' > ')); await L.shot(page,'schedule-changes-X-020','02-holiday-form-keyboard');
 await page.keyboard.press('Enter'); await page.waitForTimeout(25000); log('after add: '+(await L.text(page,6000)).split('\n').filter(l=>/holiday|Holiday|saved|Christmas/i.test(l)).slice(0,8).join(' | ')); log('focus: '+JSON.stringify((await H.focusInfo(page))?.label));
 await L.shot(page,'schedule-changes-X-020','03-holiday-added'); log(ev.join('\n'));
}
