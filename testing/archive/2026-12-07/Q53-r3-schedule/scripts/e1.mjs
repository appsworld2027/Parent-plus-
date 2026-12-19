import * as H from './h.mjs';
export default async function({S,L,log,q}){ const page=S.coach.page;
 const dump=async(t)=>{ log('=== '+t); log(await H.body(page,4,70,3500)); log(JSON.stringify(await page.locator('input,textarea,select,button,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,45)+(e.value?'='+e.value:''))).then(a=>a.filter(x=>!/^(Sat|Sun|Mon|Tue|Wed|Thu|Fri),/.test(x))))); };
 await H.day(page,'Tue, 8 Dec'); await page.getByRole('button',{name:'Edit class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(2000); await dump('edit'); await H.shot?.(page);
 await H.sched(page); await page.getByRole('button',{name:'Repeating schedule'}).click(); await page.waitForTimeout(1500); await dump('repeat');
 await H.sched(page); await page.getByRole('button',{name:'Holidays'}).click(); await page.waitForTimeout(1500); await dump('holidays');
 await page.getByRole('button',{name:'Menu'}).first().click(); await page.waitForTimeout(800); await page.getByText('My Teaching Path',{exact:true}).first().click(); await page.waitForTimeout(2500); await dump('teachingpath');
}
