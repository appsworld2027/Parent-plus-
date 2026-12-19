import {today,discard} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach2'); const tile=async()=>(await L.btns(page)).filter(x=>/^Attendance:/.test(x)).join('');
 const mark=async(time,status)=>{ await today(page); await page.waitForTimeout(2000); await page.getByRole('button',{name:new RegExp('Open attendance for Tile Batch at '+time)}).click(); await page.waitForTimeout(3000);
   for(const n of ['Tia Test','Uma Test']) await page.getByRole('radio',{name:`${n}: ${status}`,exact:true}).click();
   await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(4000); const b=page.getByRole('button',{name:'Back to classes',exact:true}); if(await b.count()) await b.click(); await page.waitForTimeout(800); await discard(page); };
 await mark('15:00','excused'); await today(page); await page.waitForTimeout(3500); log('excused only: '+await tile()); await page.getByRole('button',{name:/^Attendance:/}).scrollIntoViewIfNeeded(); await L.shot(page,'attendance-tile-safety-badges-SC-004','02-excused-only-no-data');
 await mark('15:40','absent'); await today(page); await page.waitForTimeout(3500); log('all absent: '+await tile()); await L.shot(page,'attendance-tile-safety-badges-SC-005','01-all-absent-0pct');
 await mark('16:20','present'); await today(page); await page.waitForTimeout(3500); log('absent+present: '+await tile()); await L.shot(page,'attendance-tile-safety-badges-SC-002','01-mixed-50pct');
}
