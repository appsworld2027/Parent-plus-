import {openSched as openAtt} from './h6.mjs'; import {checked} from './h4.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const ev=[]; const t0=Date.now(); const T=()=>((Date.now()-t0)/1000).toFixed(1)+'s';
 p.on('request',r=>{ if(r.method()==='POST'&&/save_class/.test(r.url())) ev.push(T()+' REQ'); }); p.on('requestfailed',r=>{ if(/save_class/.test(r.url())) ev.push(T()+' FAIL '+r.failure()?.errorText); });
 await openAtt(p,'21:10'); await p.getByRole('button',{name:/Apply parent signals/}).click(); await p.waitForTimeout(400);
 for(const n of ['Aarav Test','Dev Test','Kiara Test','Meera Test','Riya Kapoor Test']) await p.getByRole('radio',{name:`${n}: present`,exact:true}).click();
 await p.route(/save_class_attendance/,r=>r.abort('internetdisconnected')); await p.getByRole('button',{name:'Save attendance to class'}).click();
 for(const s of [3,10,20,40]){ await p.waitForTimeout((s-(Date.now()-t0)/1000>0?s-(Date.now()-t0)/1000:0)*1000); const b=await L.btns(p); log(T()+' btn: '+b.filter(x=>/Save|wait|Retry/i.test(x)).join('/')+' | msg: '+(await L.text(p,3000)).split('\n').filter(l=>/not saved|could not|Reference|retry|Try again|offline|connection/i.test(l)).slice(0,2).join(' / ')); }
 log(ev.join(' , ')); await L.shot(p,'signal-attendance-X-010','03-offline-after-40s'); await p.unroute(/save_class_attendance/); }
