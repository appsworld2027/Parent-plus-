// coach: Today > Speak feedback; q.chip = class chip to select (optional); q.id = shot id; records 4 s, waits for the review
export default async function({page,L,log,q}){
  const id=q.get('id')||'coach-w1-voice-feedback-V4-S-20';
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500);
  const t0=Date.now(); await page.getByRole('button',{name:'Speak feedback',exact:true}).first().click();
  await page.getByRole('button',{name:'Start recording'}).waitFor({timeout:20000});
  log('Recorder visible after '+(Date.now()-t0)+' ms; steps before recording: none asked? whichClass='+/Which class/.test(await L.text(page,3000)));
  log('buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Speak about|Start|Type|Back/.test(b))));
  await L.shot(page,id,'01-recorder-first-class');
  const chip=q.get('chip'); if(chip){ await page.getByRole('button',{name:'Speak about '+chip}).click(); await page.waitForTimeout(800); await L.shot(page,id,'02-chip-'+chip.split(' ')[0]); log('after chip: pressed='+await page.getByRole('button',{name:'Speak about '+chip}).getAttribute('aria-pressed')+' recorderStill='+(await page.getByRole('button',{name:'Start recording'}).count())); }
  if(q.get('norec')) return;
  await page.getByRole('button',{name:'Start recording'}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:/Stop/}).click(); const ts=Date.now();
  for(let i=0;i<90;i++){ await page.waitForTimeout(1000); const t=await L.text(page,5000); if(/Approve and send in app|could not be made|Needs assigning/.test(t)&&!/Making a draft/.test(t)) break; }
  log('review after '+Math.round((Date.now()-ts)/1000)+' s'); await L.shot(page,id,'03-review-'+(chip||'first').split(' ')[0]); log(await L.text(page,2500));
}
