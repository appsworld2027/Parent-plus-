import {openClass,mark} from './att3.mjs';
const ALL=['Aarav Test','Dev Test','Kiara Test','Meera Test','Ria Test','Riya Kapoor Test'];
const P=(over={})=>Object.fromEntries(ALL.map(n=>[n,over[n]||'present']).filter(([n,m])=>m!=='skip'));
export default async function({getPage,L,log}){ const p=await getPage('coachb');
 const plan=[['Wed, 2 Dec','16:00',P()],['Thu, 3 Dec','16:00',P()],['Fri, 4 Dec','16:00',P()],['Sat, 5 Dec','16:00',P({'Aarav Test':'absent'})],['Sun, 6 Dec','16:00',P({'Aarav Test':'absent'})],
  ['Mon, 7 Dec','19:00',P({'Aarav Test':'absent','Ria Test':'absent','Dev Test':'absent','Meera Test':'skip','Riya Kapoor Test':'excused'})]];
 for(const [d,t,m] of plan){ try{ await openClass(p,d,t); await mark(p,m); log((d||'Mon 7 Dec')+' '+t+' saved: '+(await L.text(p,1800)).split('\n').filter(l=>/Present:|saved|error|could/i.test(l)).slice(0,2).join(' / ')); }catch(e){ log((d||'7Dec')+' '+t+' ERR '+e.message.split('\n')[0]); } }
}
