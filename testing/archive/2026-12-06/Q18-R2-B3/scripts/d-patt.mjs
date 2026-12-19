export default async function(S,log){ const L=S.L; const pp=S.pages.parent.page; const out=[];
 const h=async r=>{ if(/get_parent_attendance_sessions/.test(r.url())){ let b=''; try{b=(await r.text()).slice(0,300)}catch{} out.push(r.status()+' '+b); } }; pp.on('response',h);
 for(let i=0;i<2;i++){ await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(15000); }
 pp.off('response',h); log(JSON.stringify(out)); const t=await L.texts(pp,3000); log(t.slice(0,600)); await L.shot(pp,'Q42-parent','04-attendance-500'); }
