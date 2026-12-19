const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Today'); await page.waitForTimeout(2000); await page.getByRole('button',{name:'Speak feedback'}).first().click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Start recording'}).click(); await page.waitForTimeout(5000); log('recording: '+JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))));
  await L.shot(page,'coach-w1-voice-feedback-SC-029','01-recording');
  const stop=page.getByRole('button',{name:/Stop|Finish|Done/}).first(); await stop.click(); 
  for(let i=0;i<24;i++){ await page.waitForTimeout(5000); const t=await L.text(page,3000); const st=t.split('\n').filter(l=>/Saving|Making a draft|Transcrib|Splitting|Working|failed|Try again|Review|draft|child note/i.test(l)).join('|').slice(0,160); if(i%3===0) log((i*5)+'s '+st); if(!/Saving|Making a draft|Transcrib|Splitting|Working/i.test(t)) break; }
  log((await L.text(page,4000)).split('\n').slice(4,50).join('|')); log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(0,1200));
  await L.shot(page,'coach-w1-voice-feedback-SC-029','02-review');
}
