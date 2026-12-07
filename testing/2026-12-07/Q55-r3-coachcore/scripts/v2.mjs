const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Today'); await page.waitForTimeout(3000);
  const row=page.getByRole('button',{name:/draft|voice/i}); log('today voice rows: '+JSON.stringify((await L.buttons(page)).filter(x=>/draft|voice|Speak|Review/i.test(x))));
  await page.getByRole('button',{name:/voice note drafts? to review/}).first().click(); await page.waitForTimeout(4000); log('review screen: '+(await L.text(page,1500)).split('\n').slice(4,12).join('|'));
  const notes=await page.locator('textarea,input[type=text]').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||'')+': '+e.value.slice(0,160)));
  log('notes: '+JSON.stringify(notes));
  const ap=page.getByRole('button',{name:'Send to parents'}); log('send disabled='+await ap.isDisabled()+' aria='+await ap.getAttribute('aria-disabled'));
  await page.getByRole('button',{name:'Send to parents'}).scrollIntoViewIfNeeded(); await L.shot(page,'coach-w1-voice-feedback-V4-S-21','01-send-disabled-unassigned');
  await ap.click({force:true}).catch(()=>{}); await page.waitForTimeout(1500); log('after forced click: '+(await L.lines(page,/Assign or discard|sent|Sent|saved/i)).join('|').slice(0,200));
  await page.getByRole('button',{name:'Assign note 1 to Ria Test'}).click(); await page.waitForTimeout(3000);
  log('after assign1: '+(await L.lines(page,/Needs assigning|Assign or discard|Ria Test/i)).slice(0,6).join('|').slice(0,300));
  await page.getByRole('button',{name:/Skip Unassigned note/}).first().click(); await page.waitForTimeout(2500);
  log('after skip: '+(await L.lines(page,/Needs assigning|Assign or discard|Skipped|skipped/i)).slice(0,6).join('|'));
  log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(0,600));
  await L.shot(page,'coach-w1-voice-feedback-SC-029','03-assigned-one-skipped-one');
}
