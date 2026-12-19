import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/|account_requests/);
 await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1000); await p.getByText('Settings and account',{exact:true}).first().click(); await p.waitForTimeout(2500);
 await p.getByRole('button',{name:'Settings',exact:true}).click(); await p.waitForTimeout(3500);
 log((await L.text(p,5000)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(p))); await L.shot(p,'st1','settings');
 const dl=p.getByRole('button',{name:'Download my data'}); if(await dl.count()){ const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}).catch(()=>null),dl.click()]); await p.waitForTimeout(3000); log('download: '+(d?d.suggestedFilename():'none')); if(d){ await d.saveAs(L.DIR+'logs/download-my-data.json'); } log((await L.text(p,5000)).split('\n').filter(l=>/data|download|saved|could/i.test(l)).slice(0,6).join(' | ')); await L.shot(p,'st1','after-download'); }
 log(ev.join('\n').slice(0,800)); }
