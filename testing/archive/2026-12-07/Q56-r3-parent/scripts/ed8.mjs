export default async function({coach,parent,L,log}){
  const ev=[]; coach.on('response',async r=>{ if(/\/rpc\//.test(r.url())&&r.request().method()==='POST') ev.push(r.url().split('/rpc/')[1]+' '+r.status()); });
  await coach.getByRole('button',{name:/Cancel Parent handoff for Ria Q56 Test/}).first().click(); await coach.waitForTimeout(2500);
  log(JSON.stringify((await L.buttons(coach)).filter(b=>/cancel|confirm|yes|withdraw/i.test(b))));
  const c=coach.getByRole('button',{name:/Confirm|Yes|Cancel handoff|Withdraw/i}); if(await c.count()){ await c.first().click(); await coach.waitForTimeout(3500); }
  log('coach: '+(await L.lines(coach,/cancel|withdraw|no longer/i,12000)).slice(0,4).join(' | ')); log(ev.join(' ; '));
  await parent.getByRole('button',{name:'Refresh',exact:true}).first().click(); await parent.waitForTimeout(4500); const t=await L.text(parent,7000); const a=t.indexOf('From coaches'); log('parent: '+(t.match(/\d+ updates? from your coaches/)||['?'])[0]+' | '+t.slice(a,a+700).replace(/\n+/g,' / ').replace(/Fictional R3 Q56 Studio · COACH FEEDBACK /g,'#'));
  await parent.getByText(/updates? from your coaches/).first().scrollIntoViewIfNeeded(); await L.shot(parent,'child-progress-timeline-X-023','04-parent-after-cancel');
}
