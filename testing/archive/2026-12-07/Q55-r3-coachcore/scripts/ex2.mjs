import {today} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coachb'); await today(page);
 await page.getByRole('button',{name:'Open attendance for Clay Juniors at 16:00'}).click(); await page.waitForTimeout(3000);
 log((await L.text(page,4000)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'ex2','attendance');
}
