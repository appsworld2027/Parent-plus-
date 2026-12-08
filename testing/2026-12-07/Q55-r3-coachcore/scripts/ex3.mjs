import {today} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coachb');
 await page.getByRole('button',{name:'Class photos, videos and consent'}).click(); await page.waitForTimeout(2500);
 log((await L.text(page,5000)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); log(JSON.stringify(await page.locator('input[type=file]').evaluateAll(e=>e.map(x=>x.accept+'|'+(x.getAttribute('aria-label')||''))))); await L.shot(page,'ex3','media');
}
