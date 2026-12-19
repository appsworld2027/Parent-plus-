import {today} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach2'); const tile=async()=>(await L.btns(page)).filter(x=>/^Attendance:/.test(x)).join('');
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Fictional QA test cancel'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(4000);
 log((await L.text(page,2500)).split('\n').filter(l=>/cancel/i.test(l)).slice(0,5).join(' / '));
 await today(page); await page.waitForTimeout(4000); log('after cancelling absent class (future 21:00 unmarked): '+await tile()); await page.getByRole('button',{name:/^Attendance:/}).scrollIntoViewIfNeeded(); await L.shot(page,'attendance-tile-safety-badges-SC-002','02-cancelled-and-future-ignored-100pct'); 
 // failed load
 await page.route('**/rest/v1/attendance*',r=>r.abort()); await page.route('**/rpc/**attend**',r=>r.abort());
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1200); await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(4500);
 log('failed load tile: '+await tile()); await L.shot(page,'attendance-tile-safety-badges-SC-003','01-failed-load');
 await page.unroute('**/rest/v1/attendance*'); await page.unroute('**/rpc/**attend**'); }
