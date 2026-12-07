import {openAtt} from './h5.mjs'; import {checked} from './h4.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach',[393,844]); const ev=[]; p.on('response',async r=>{ if(r.request().method()!=='GET'&&/supabase/.test(r.url())) ev.push(r.status()+' '+r.url().replace(/^.*v1\//,'').slice(0,40)); });
 await openAtt(p,'19:00'); log((await L.text(p,1500)).split('\n').filter(l=>/marked|signal|draft/i.test(l)).join(' / '));
 const ap=p.getByRole('button',{name:/Apply parent signals/}); if(await ap.count()) await ap.click(); await p.waitForTimeout(600); log('after apply: '+await checked(p));
 await p.getByRole('button',{name:'Save attendance to class'}).click(); await p.waitForTimeout(5000); log(ev.join(' | ')); log((await L.text(p,2500)).split('\n').filter(l=>/saved|Present:|Late:|error|wait|could|Reference/i.test(l)).slice(0,4).join(' / ')); await L.shot(p,'signal-attendance-X-006','01-device3-saved'); }
