export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.day(page,'Tue, 8 Dec');
 // 401 first
 await page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'PGRST301',message:'JWT expired'})}));
 await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(800);
 log(JSON.stringify((await H.controls(page)).filter(x=>/reason|Confirm|Keep|cancel/i.test(x))));
 await page.getByLabel(/Reason for cancelling/).fill('Teacher unwell (fictional Q53R)');
 await page.getByRole('button',{name:'Confirm cancel class',exact:true}).click(); await page.waitForTimeout(3500);
 log('401: '+(await L.text(page,1500)).split('\n').filter(l=>/cancel|retry|sign|expired|session|Reference/i.test(l)).join(' | '));
 await H.shots(page,['cancel-reason-X-016'],'R01-cancel-401');
 await page.unroute('**/rest/v1/rpc/**');
 await H.day(page,'Tue, 8 Dec');
 await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(800);
 await page.getByLabel(/Reason for cancelling/).fill('Teacher unwell (fictional Q53R)');
 await page.getByRole('button',{name:'Confirm cancel class',exact:true}).click(); await page.waitForTimeout(3500);
 log('cancel: '+(await L.text(page,1800)).split('\n').filter(l=>/cancel|notice|famil/i.test(l)).join(' | '));
 await H.shots(page,['cancel-reason-X-010'],'R01-cancelled');
 const n=page.getByRole('button',{name:/Send notice to/}); log('notice btn '+await n.count()); if(await n.count()){ log(await n.first().innerText()); await n.first().click(); await page.waitForTimeout(4000); log('after: '+(await L.text(page,1800)).split('\n').filter(l=>/notice|told|famil|sent/i.test(l)).join(' | ')); }
 await H.shots(page,['cancel-reason-X-010'],'R02-notice-sent');
}
