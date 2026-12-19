// Read-only: Today Needs you voice row + audio files this coach can see in bucket voice-notes.
export default async function({page,L,log}){
  let H=null; page.on('request',r=>{ const h=r.headers(); if(!H&&h.authorization&&/supabase\.co\/rest/.test(r.url())) H={authorization:h.authorization,apikey:h.apikey,base:r.url().replace(/\/rest\/.*/,'')}; });
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(7000);
  const tx=await L.text(page,6000); log('NEEDS YOU: '+(tx.match(/\d+ voice note drafts? to review/)?.[0]||'no voice row'));
  await L.shot(page,'QA-DEF-1905','02-today-after-close');
  const out=await page.evaluate(async H=>{ const r=await fetch(H.base+'/storage/v1/object/list/voice-notes',{method:'POST',headers:{authorization:H.authorization,apikey:H.apikey,'content-type':'application/json'},body:JSON.stringify({prefix:'4cc9d32d-53a7-4010-8fcd-f05f72aa62fa',limit:100})}); return r.status+' '+JSON.stringify((await r.json()).map(o=>[o.name,o.created_at]))},H);
  log('STORAGE voice-notes/<academy>: '+out);
}
