import {openMedia,pickSubjects,F} from './m.mjs';
export default async function({getPage,L,log,q}){ const page=await getPage('coachb'); const cases=JSON.parse(q.get('cases')); // [[kind,file,tag]]
 for(const [kind,file,tag,who] of cases){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openMedia(page); await pickSubjects(page,who||['Ria Test']);
  let fc; try{ [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:10000}),page.getByRole('button',{name:'Choose consented class '+kind,exact:true}).click()]); }catch(e){ log(tag+': no chooser: '+e.message.split('\n')[0]); continue; }
  const t0=Date.now(); await fc.setFiles(F+file);
  { let last='',same=0; for(let i=0;i<60&&same<7;i++){ await page.waitForTimeout(1000); const t=await L.text(page,7000); const k=t.split('\n').filter(l=>/saved privately|could not|Choose a|Choose an|Upload not|Saved class media/.test(l)).join('|'); if(k===last) same++; else {same=0;last=k;} } }
  const t=await L.text(page,7000); const m=t.split('\n').filter(l=>/saved privately|could not|Choose a|Choose an|Upload not|Saved class media/.test(l)).slice(0,4).join(' | ');
  log(`${tag} [${file}] ${Math.round((Date.now()-t0)/1000)}s: ${m}`); await L.shot(page,'md4',tag);
  const r=page.getByRole('button',{name:'Retry same class media upload'}); if(await r.count()){ log('  has Retry same upload button'); }
 }}
