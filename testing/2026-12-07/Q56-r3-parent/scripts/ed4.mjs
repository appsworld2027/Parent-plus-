export default async function({coach,parent,L,log}){
  await parent.getByRole('button',{name:'Refresh',exact:true}).first().click(); await parent.waitForTimeout(4500); const t=await L.text(parent,7000); const a=t.indexOf('From coaches'); log('parent: '+(t.match(/\d+ updates? from your coaches/)||['?'])[0]+' | '+t.slice(a,a+800).replace(/\n+/g,' / ').replace(/Fictional R3 Q56 Studio · COACH FEEDBACK /g,'#'));
  await parent.getByText(/updates? from your coaches/).first().scrollIntoViewIfNeeded(); await L.shot(parent,'child-progress-timeline-X-024','02-parent-after-share'); await L.shot(parent,'child-progress-timeline-X-023','02-parent-after-share');
}
