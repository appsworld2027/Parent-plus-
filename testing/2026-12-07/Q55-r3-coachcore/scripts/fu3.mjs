import {dd} from './att3.mjs';
const sect=async(p,L)=>{ const t=await L.text(p,200000); const a=t.indexOf('Follow-ups'); const b=t.indexOf('Announce to a batch'); return t.slice(a,b>a?b:a+900).replace(/\n+/g,' | '); };
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); let H=null;
 p.on('request',r=>{ const h=r.headers(); if(!H&&h.authorization&&/supabase\.co\/rest/.test(r.url())) H={authorization:h.authorization,apikey:h.apikey,base:r.url().replace(/\/rest\/.*/,'')}; });
 await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await p.waitForTimeout(2500);
 const ACAD='38704447-1e9d-4b61-93a0-8b38596a98e8';
 const out=await p.evaluate(async([H,ACAD])=>{ let ok=0,err=''; const hdr={authorization:H.authorization,apikey:H.apikey,'content-type':'application/json'};
   const cnt=async()=>{ const r=await fetch(H.base+'/rest/v1/coach_followups?select=id&status=eq.open&academy_id=eq.'+ACAD,{headers:hdr}); return (await r.json()).length; };
   let n=await cnt(); const start=n;
   for(;n<200;n++){ const r=await fetch(H.base+'/rest/v1/rpc/add_followup',{method:'POST',headers:hdr,body:JSON.stringify({target_academy:ACAD,title_in:'Bulk fictional follow-up '+(n+1),kind_in:'other',student_in:null,due_in:null})}); if(r.ok) ok++; else { err=r.status+' '+(await r.text()).slice(0,100); break; } }
   return {start,ok,err,now:await cnt()}; },[H,ACAD]);
 log('bulk via app RPC (page session): '+JSON.stringify(out));
 await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await p.waitForTimeout(3500);
 const T=p.getByLabel('Follow-up title',{exact:true}), A=p.getByRole('button',{name:'Add follow-up',exact:true});
 await T.fill('The 201st open item'); await A.click(); await p.waitForTimeout(3500); const s=await sect(p,L); log('201st: '+s.split('|').filter(x=>/could not|Could not|200|201st/i.test(x)).join('|')+' ; listed? '+s.includes('The 201st open item')+' field="'+await T.inputValue()+'"');
 await T.scrollIntoViewIfNeeded(); await L.shot(p,'followups-SC-004','01-201st-refused');
 await p.getByRole('button',{name:'Close Bulk fictional follow-up 1 as Done',exact:true}).first().click(); await p.waitForTimeout(3500);
 await A.click(); await p.waitForTimeout(3500); const s2=await sect(p,L); log('after closing one then add: listed? '+s2.includes('The 201st open item')+' msg '+s2.split('|').filter(x=>/could not|Could not|added/i.test(x)).join('|')); await T.scrollIntoViewIfNeeded(); await L.shot(p,'followups-SC-004','02-after-close-room');
}
