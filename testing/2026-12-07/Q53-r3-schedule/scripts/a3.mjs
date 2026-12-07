export default async function({S,L,log,q}){ const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await page.getByRole('button',{name:/^Send notice to/}).click(); await page.waitForTimeout(3500);
 log((await L.text(page,3500)).split('\n').slice(20,50).join(' | '));
 await L.shots(page,['cancel-reason-X-018','cancel-reason-SC-007'],'01-notice-sent'); log(ev.join('\n'));
 // parent view
 const pp=S.parent.page; await pp.reload({waitUntil:'networkidle'}); log('parent after reload: '+(await L.text(pp,500)).replace(/\n/g,' | '));
}
