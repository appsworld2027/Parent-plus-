export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/(cancel|post_batch|send)/);
 await H.day(page,q.get('day')||'Wed, 9 Dec'); log('day view: '+(await H.body(page,28,50)));
 await page.evaluate(()=>{document.activeElement?.blur();}); await page.mouse.click(5,5);
 const r=await H.tabTo(page,/^Cancel class Sunrise Under-10 at 16:00/,120); log('cancel btn '+r.ok); if(!r.ok) return; await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
 log('focus after open: '+JSON.stringify((await H.focusInfo(page))?.label));
 const t=await H.tabTo(page,/Reason for cancelling/,4); log('Tab x<=4 reaches reason: '+t.ok+' '+t.seen.join(' > '));
 if(!t.ok){ const s=await H.tabTo(page,/Reason for cancelling/,8,'Shift+Tab'); log('Shift+Tab reaches reason: '+s.ok+' '+s.seen.join(' > ')); if(!s.ok) return; }
 await page.keyboard.type('Teacher unwell (fictional Q62)'); const c=await H.tabTo(page,/Confirm cancel class/,3); log('confirm focus '+c.ok);
 await L.shot(page,'cancel-reason-X-022','03-reason-typed-confirm-focused');
 await page.keyboard.press('Enter'); await page.waitForTimeout(30000);
 log('after confirm: '+(await H.body(page,28,50))); log('focus: '+JSON.stringify((await H.focusInfo(page))?.label));
 await L.shot(page,'cancel-reason-X-022','04-after-confirm'); log(ev.join('\n'));
}
