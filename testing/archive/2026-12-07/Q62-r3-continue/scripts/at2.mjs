export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/attendance|save_class|class_session/i); const logs=[]; page.on('console',m=>logs.push(m.text().slice(0,150)));
 const key=async(re)=>(await L.text(page,6000)).split('\n').filter(l=>re.test(l)).join(' | ');
 await page.getByRole('button',{name:'Mark all present'}).click(); await page.waitForTimeout(500);
 await page.route('**/rest/v1/rpc/*attendance*',async r=>{ await r.fetch(); await r.abort('connectionreset'); });
 await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(6000);
 log('LOST RESPONSE: '+await key(/saved|Saved|marked|could not|Could not|retry|Reference|conflict|device/i)+' || alerts '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')); await H.shots(page,['core-classes-attendance-X-021'],'01-save-response-lost'); await page.unroute('**/rest/v1/rpc/*attendance*');
 await page.getByRole('button',{name:'Save attendance to class'}).click().catch(()=>log('no save button')); await page.waitForTimeout(5000);
 log('RETRY: '+await key(/saved|Saved|marked|could not|Could not|retry|Reference|conflict|device|revision/i)+' || alerts '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')); await H.shots(page,['core-classes-attendance-X-021'],'02-retry');
 log(ev.join('\n').slice(0,1800)); }
