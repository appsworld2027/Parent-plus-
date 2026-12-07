import {start,tab,shot,rec,dump} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Schedule'); await p.getByRole('button',{name:/^Attendance for QS/}).first().click(); await p.waitForTimeout(3500);
await p.getByText('View attendance history').click(); await p.waitForTimeout(3000); const t=await body(p); await shot(p,'attendance-correction-X-006--history',true);
const k=t.indexOf('Marked wrongly'); await rec(p,'corr-history',{found:k>=0,hist:t.slice(Math.max(0,k-400),k+300)}); dump('hist'); await b.close();
