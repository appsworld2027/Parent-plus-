import {checked} from './h4.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach',[393,844]); const ev=[]; p.on('request',r=>{ if(r.method()==='POST'&&/supabase/.test(r.url())&&!/get_|list_|announcement|student_safety/.test(r.url())) ev.push(r.url().replace(/^.*v1\//,'').slice(0,40)); });
 const d=p.getByRole('button',{name:'Dismiss',exact:true}); if(await d.count()) await d.first().click();
 for(const [n,m] of Object.entries({'Aarav Test':'present','Dev Test':'present','Kiara Test':'absent','Meera Test':'present','Riya Kapoor Test':'present'})) await p.getByRole('radio',{name:`${n}: ${m}`,exact:true}).click();
 log('before: '+await checked(p)); const s=p.getByRole('button',{name:'Save attendance to class'}); await s.dblclick({delay:5}); await p.keyboard.press('Enter'); await p.waitForTimeout(6000);
 log('write calls: '+ev.join(' , ')); log((await L.text(p,2500)).split('\n').filter(l=>/saved|Present:|Late:|error|wait|could|Reference/i.test(l)).slice(0,4).join(' / ')); log('after: '+await checked(p)); await L.shot(p,'signal-attendance-X-008','05-double-tap-saved-once'); }
