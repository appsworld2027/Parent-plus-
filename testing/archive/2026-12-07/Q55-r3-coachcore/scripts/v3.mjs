const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  const ev=[]; page.on('request',r=>{ if(/rpc\/(save_observation|finish|approve|voice|finalize|save_voice)/.test(r.url())) ev.push(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,80)); });
  await tab(page,'Today'); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:/voice note drafts? to review/}).first().click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Assign note 1 to Ria Test'}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Skip Unassigned note 2'}).click(); await page.waitForTimeout(2500);
  log('state: '+(await L.lines(page,/Needs assigning|Assign or discard|Skipped|Send to parents|Note for/i)).join('|').slice(0,400));
  const ap=page.getByRole('button',{name:'Send to parents'}); log('send disabled='+await ap.isDisabled());
  await ap.scrollIntoViewIfNeeded(); await L.shot(page,'coach-w1-voice-feedback-SC-029','04-ready-to-send');
  await ap.dblclick(); await page.waitForTimeout(9000);
  log('after send: '+(await L.text(page,2500)).split('\n').slice(4,20).join('|').slice(0,500)); log('rpcs: '+ev.join(' ; '));
  await L.shot(page,'coach-w1-voice-feedback-SC-029','05-after-send');
}
