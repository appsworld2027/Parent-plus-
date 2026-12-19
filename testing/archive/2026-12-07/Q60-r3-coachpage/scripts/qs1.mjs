// new1: quick-start validation (nothing is created: every case must be refused)
export default async function({page,L,log}){
  const nm=page.getByLabel('Class name',{exact:true}), tm=page.getByLabel('Start time today (24-hour)',{exact:true}), ch=page.getByLabel('First names, one per line',{exact:true});
  await nm.scrollIntoViewIfNeeded(); await L.shot(page,'quick-start-safety-card-X-025','01-no-data-form');
  const a=(n)=>'a'.repeat(n); const kids=n=>Array.from({length:n},(_,i)=>'Child '+(i+1)).join('\n');
  const cases=[['13-blank-name','','16:30','Kid A','X-004'],['16-spaces-name','     ','16:30','Kid A','X-004'],['10-name101',a(101),'16:30','Kid A','X-004'],['11-time2500','Q60 Clay','25:00','Kid A','X-008'],['14-time1630','Q60 Clay','1630','Kid A','X-008'],['17-time-empty','Q60 Clay','','Kid A','X-008'],['08-time2300','Q60 Clay','23:00','Kid A','X-008'],['12-no-kids','Q60 Clay','16:30','','SC-008'],['09-13kids','Q60 Clay','16:30',kids(13),'X-004'],['15-kid101','Q60 Clay','16:30',a(101),'SC-008']];
  for(const [k,n,t,c,row] of cases){
    await nm.fill(n); await tm.fill(t); await ch.fill(c);
    await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(700);
    const err=(await page.locator('[role=alert]').allInnerTexts()).join(' / ');
    const body=await L.text(page,6000); const created=/Setting up|Attendance saved|Mark attendance/.test(body);
    log(`case ${k} -> alert="${err}" created=${created}`); await L.shot(page,'quick-start-safety-card-'+row,`case-${k}`);
  }
}
