import {start,tab,shot,rec,dump} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const diff=async(f)=>{ const a=(await body(p)).split('\n'); await f(); await p.waitForTimeout(3500); const c=(await body(p)).split('\n'); return c.filter(l=>!a.includes(l)).slice(0,12); };
await tab(p,'Schedule'); await p.waitForTimeout(1500);
const d=await diff(()=>p.getByRole('button',{name:/^Remind families about Chess Basics.*17:00/}).first().click()); await rec(p,'remind-second-tap',{d}); await shot(p,'class-reminders-X-015--second-tap-misleading');
dump('remind2'); await b.close();
