import {today,discard} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach2'); const tile=async()=>(await L.btns(page)).filter(x=>/^Attendance:/.test(x)).join('');
 await discard(page); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
 await page.getByRole('button',{name:'Cancel class Tile Batch at 15:40'}).click(); await page.waitForTimeout(1500); log((await L.text(page,2000)).split('\n').filter(l=>/cancel|reason|marked|attendance/i.test(l)).slice(0,8).join(' / ')); log(JSON.stringify((await L.btns(page)).filter(x=>/cancel|reason|confirm|keep|Yes/i.test(x)))); await L.shot(page,'t3','cancel-dialog'); }
