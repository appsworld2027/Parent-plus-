// keyboard-only cancel on Wed 9 Dec class (cancel-reason-X-022)
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Wed, 9 Dec'); await page.evaluate(()=>{document.activeElement?.blur();}); await page.mouse.click(5,5);
 const r=await H.tabTo(page,/^Cancel class Sunrise Under-10 at 16:00/,120); log('tab to Cancel ok='+r.ok+' n='+r.n);
 await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
 log('after open focus: '+JSON.stringify(await H.focusInfo(page)));
 const seq=[]; for(let i=0;i<8;i++){ await page.keyboard.press('Tab'); await page.waitForTimeout(80); const f=await H.focusInfo(page); seq.push(f?.label||'-'); } log('tab cycle in dialog: '+seq.join(' > '));
 await L.shot(page,'cancel-reason-X-022','01-dialog-open');
 await page.keyboard.press('Escape'); await page.waitForTimeout(800); log('after Escape: dialogVisible='+await page.getByRole('button',{name:'Confirm cancel class'}).isVisible().catch(()=>false)+' focus='+JSON.stringify(await H.focusInfo(page)));
 if(!(await page.getByRole('button',{name:'Confirm cancel class'}).isVisible().catch(()=>false))){ const r2=await H.tabTo(page,/^Cancel class Sunrise Under-10 at 16:00/,120); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); }
 // reach the reason field by keyboard
 const r3=await H.tabTo(page,/Reason for cancelling/,10); log('reason field via Tab: '+r3.ok+' '+r3.seen.join(' > '));
 await page.keyboard.type('Teacher unwell (fictional Q62)'); const r4=await H.tabTo(page,/Confirm cancel class/,6); log('confirm via Tab: '+r4.ok+' '+r4.seen.join(' > '));
 await page.keyboard.press('Enter'); await page.waitForTimeout(25000);
 log('after confirm: '+(await L.text(page,5000)).split('\n').filter(l=>/cancel|Cancel|notice|Send|Restore|families|Teacher/i.test(l)).slice(0,10).join(' | ')); log('focus: '+JSON.stringify(await H.focusInfo(page)));
 await L.shot(page,'cancel-reason-X-022','02-after-confirm'); log(ev.join('\n'));
}
