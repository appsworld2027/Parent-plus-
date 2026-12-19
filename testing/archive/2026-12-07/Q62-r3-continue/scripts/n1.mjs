export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const A=page.getByLabel('Announcement text',{exact:true}); await A.scrollIntoViewIfNeeded();
 const st=async()=> (await L.text(page,12000)).split('\n').filter(l=>/announce|told|family|families|sent|Sent|could not|already|0 of|of 500|Retry|retry|connected/i.test(l)).slice(0,10).join(' | ');
 // X-005 valid values
 for(const [v,id] of [['  Hello families, bring an apron (fictional Q53)  ','a'],['कक्षा में स्वागत है — कृपया एप्रन लाएं (काल्पनिक)','b']]){
  await A.fill(v); await H.shots(page,['class-announcements-CP12.3-H'],'0-before-send-'+id);
  await page.getByRole('button',{name:'Send announcement'}).click(); await page.waitForTimeout(3500); log(id+' -> '+await st());
  await H.shots(page,['class-announcements-X-005'],'0-sent-'+id);
 }
 log(ev.filter(e=>/announcement/.test(e)).map(e=>e.slice(0,240)).join('\n'));
 // boundary 500 / 501
 await A.fill('x'.repeat(501)); log('501 field value length '+(await A.inputValue()).length+' ; '+await st());
}
