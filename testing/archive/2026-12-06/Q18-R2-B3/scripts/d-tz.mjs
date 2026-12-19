export default async function(S,log,[mode]){ const L=S.L; const o=await S.mk('tz'+mode,{tz:mode==='kiri'?'Pacific/Kiritimati':'America/New_York'}); const q=o.page;
 if(mode!=='kiri') await q.clock.install({time:new Date(mode)});
 await q.goto(L.BASE); await q.waitForTimeout(4000); await q.getByLabel('Email address').fill(S.email.owner); await q.getByLabel('Password',{exact:true}).fill(S.pw.owner); await q.getByRole('button',{name:'Sign in',exact:true}).click();
 await q.waitForTimeout(15000); await L.settle(q);
 const u=await L.texts(q,12000); log(mode, u.slice(0,120), '|DATE', u.match(/(Sunday|Monday), \d+ Dec/)?.[0], '|', u.match(/Today’s classes \| [^|]*\|[^|]*/)?.[0], '|', u.slice(u.indexOf('Attendance alerts'),u.indexOf('Attendance alerts')+120));
 await L.shot(q,'attendance-patterns-X-012', mode==='kiri'?'01-device-utc+14':'02-clock-'+mode.replace(/[:]/g,''));
 log(JSON.stringify(q.__log).slice(0,400)); await o.browser.close(); }
