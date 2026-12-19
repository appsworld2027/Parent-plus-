export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const a=page.getByLabel('Announcement text',{exact:true}); 
 log('len after 501 fill: '+(await a.inputValue()).length+' disabled? '+await page.getByRole('button',{name:'Send announcement'}).isDisabled());
 await a.fill('a'.repeat(500)); const sb=page.getByRole('button',{name:'Send announcement'}); await sb.click(); await page.waitForTimeout(3500);
 log((await L.text(page,20000)).split('\n').filter(l=>/sent|Announcement|could not|told|queued/i.test(l)).slice(0,5).join(' | ')); log(ev.filter(e=>/announce/.test(e)).map(e=>e.slice(0,120)).join('\n'));
 await H.shots(page,['class-announcements-X-005'],'R01-sent500');
}
