export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.day(page,'Tue, 8 Dec');
 await page.getByRole('button',{name:'Cancel class Saturday U12 at 16:30'}).click(); await page.waitForTimeout(600);
 await page.getByLabel(/Reason for cancelling/).fill('Venue closed (fictional Q53R)'); await page.getByRole('button',{name:'Confirm cancel class',exact:true}).click(); await page.waitForTimeout(3500);
 await H.day(page,'Tue, 8 Dec');
 log('state: '+(await H.controls(page)).filter(x=>/Restore|Cancel class/.test(x)).join(','));
 await page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'PGRST301',message:'JWT expired'})}));
 await page.getByRole('button',{name:'Restore class Saturday U12 at 16:30'}).click(); await page.waitForTimeout(3500);
 log('401 restore: '+(await L.text(page,3000)).split('\n').filter(l=>/restor|retry|sign|expired|Cancelled|Reference|not/i.test(l)).slice(0,8).join(' | '));
 await H.shots(page,['schedule-changes-X-012'],'R01-restore-401');
 await page.unroute('**/rest/v1/rpc/**');
}
