export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/send_batch/);
 const A=page.getByLabel('Announcement text',{exact:true}); await A.scrollIntoViewIfNeeded();
 const st=async()=> (await L.text(page,12000)).split('\n').filter(l=>/^Sent|could not|refus|required|Write|Enter|blank|empty|too long/i.test(l)).slice(0,4).join(' | ');
 const cases=[['Test announcement: bring an apron','D01'],['a','D02'],['a'.repeat(500),'D03'],["Zoë O'Neil-D’Souza",'D08'],['     ','D06'],['','D05'],['<script>alert(1)</script>','D09'],["Robert'); DROP TABLE students;--",'D10'],['<img src=x onerror=alert(1)>','D11']];
 for(const [v,id] of cases){ await A.fill(v); await page.waitForTimeout(900); const sb=page.getByRole('button',{name:'Send announcement'}); const dis=await sb.isDisabled(); if(dis){ log(id+' send button disabled for value len '+v.length); await H.shots(page,['class-announcements-X-005'],'1-'+id+'-disabled'); continue; } await sb.click(); await page.waitForTimeout(2800); log(id+' -> '+await st()); if(id==='D03'||id==='D06'||id==='D09') await H.shots(page,['class-announcements-X-005'],'1-'+id); }
 log(ev.filter(e=>/DONE/.test(e)).map(e=>e.slice(0,120)).join('\n'));
}
