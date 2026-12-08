export default async function({coach,parent,L,log,q}){
  const pt=async(l)=>{ await parent.getByRole('button',{name:'Refresh',exact:true}).first().click(); await parent.waitForTimeout(4000); const t=await L.text(parent,6000); const a=t.indexOf('From coaches'); log(l+': '+(t.match(/\d+ updates? from your coaches/)||['?'])[0]+' | '+t.slice(a,a+700).replace(/\n+/g,' / ').replace(/Fictional R3 Q56 Studio · COACH FEEDBACK /g,'#')); };
  await parent.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await parent.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click(); await parent.waitForTimeout(3500);
  await pt('parent BEFORE share of rev 2 (rev 1 shared earlier)'); await parent.getByText(/updates from your coaches/).first().scrollIntoViewIfNeeded();
  await coach.getByRole('button',{name:'Review and share to Parent'}).first().click(); await coach.waitForTimeout(2000);
  await coach.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click(); await coach.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await coach.waitForTimeout(3500);
  log('coach: '+(await L.lines(coach,/Shared —|could not|already/i,9000)).slice(0,2).join('|'));
  await pt('parent AFTER share of rev 2'); await L.shot(parent,'child-progress-timeline-X-024','01-parent-after-edit'); await L.shot(parent,'child-progress-timeline-X-023','01-parent-after-edit');
}
