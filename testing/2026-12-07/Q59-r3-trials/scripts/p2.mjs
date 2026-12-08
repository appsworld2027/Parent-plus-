export default async function({page,L,log}){
  const T=await import('./pl.mjs?v='+Date.now()); await T.toProfile(page); const P='provider-profile-verification-'; const FX='/tmp/claude-0/s/934626150196/scratchpad/r3/fx59/';
  await T.setAll(page); await T.save(page);
  const attach=async(label,file,id,step)=>{ const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:10000}).catch(()=>null), page.getByRole('button',{name:label,exact:true}).click()]); if(!fc){ log(label+' no filechooser'); return; } await fc.setFiles(FX+file); await page.waitForTimeout(600); for(let i=0;i<40;i++){ if(!await page.locator('[role=button][aria-disabled=true]').count()) break; await page.waitForTimeout(500);} await page.waitForTimeout(800);
    const t=await page.locator('body').innerText(); const line=(t.match(/(Photo ID|Qualification):[^\n]*\n?[^\n]*/g)||[]).join(' / ').replace(/\n/g,' '); const msg=(t.match(/Use a JPG[^\n]*|This file[^\n]*|could not[^\n]*|not uploaded[^\n]*/i)||[''])[0]; log(`${file} as ${label}: ${line.slice(0,110)} msg=${msg}`); if(id) await L.shot(page,P+id,step); };
  await attach('Attach photo ID','empty.pdf','X-028','01-empty-file'); await attach('Attach photo ID','cert5mb1.png','X-028','02-5MB-plus-1'); await attach('Attach photo ID','doc.docx',null); await attach('Attach photo ID','fake.png',null);
  await attach('Attach photo ID','cert5mb.png','X-028','03-5MB-exact');
  await attach('Attach qualification','id.pdf','X-029','01-valid-pdf'); 
  await attach('Attach photo ID','id.jpg','X-029','02-valid-jpg');
}
