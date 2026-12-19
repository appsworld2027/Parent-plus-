export default async function({S,L,log,q}){ const page=S.coach.page;
 await page.getByRole('button',{name:q.get('day')||'Tue, 8 Dec',exact:true}).click(); await page.waitForTimeout(3000);
 log((await L.text(page,3500)).split('\n').slice(22).join(' | ')); log(JSON.stringify((await L.buttons(page)).slice(17))); await L.shot(page,'dbg','day');
}
