import {addStudent,today} from './h.mjs'; import {mkClass} from './h3.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach2'); const tile=async()=>(await L.btns(page)).filter(x=>/^Attendance:/.test(x)).join('');
 // batch
 await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{});
 await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.getByLabel('Batch name',{exact:true}).fill('Tile Batch'); await page.getByLabel('Room or location',{exact:true}).fill('Room 2'); await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('1000');
 await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(2500);
 await today(page); await page.waitForTimeout(2500); log('tile with no classes: '+await tile()); await L.shot(page,'attendance-tile-safety-badges-SC-004','01-no-classes');
 for(const n of ['Tia Test','Uma Test']) await addStudent(page,n,{batches:['Tile Batch'],phone:'+91 90000 54'+(n[0]==='T'?'031':'032')});
 log(await mkClass(page,'2026-12-07','15:00','15:30','Tile Batch')); log(await mkClass(page,'2026-12-07','15:40','16:10','Tile Batch')); log(await mkClass(page,'2026-12-07','16:20','16:50','Tile Batch')); log(await mkClass(page,'2026-12-07','21:00','21:30','Tile Batch'));
 await today(page); await page.waitForTimeout(2500); log('tile unmarked classes: '+await tile());
}
