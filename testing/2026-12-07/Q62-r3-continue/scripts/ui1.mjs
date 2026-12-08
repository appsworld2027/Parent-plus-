// UI states of the schedule: loading, empty, one, many (+ cancelled marking / reminder / attendance entry points)
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ids=['schedule-changes-X-014','cancel-reason-X-018','class-reminders-X-014','core-classes-attendance-X-024'];
 const sw=async(step)=>H.shots(page,ids,step);
 // loading: delay every rpc by 6 s then open Schedule tab
 await H.day(page,'Mon, 7 Dec'); await page.route('**/rest/v1/rpc/**',async r=>{ await new Promise(x=>setTimeout(x,6000)); await r.continue(); });
 await page.getByRole('button',{name:'Fri, 11 Dec',exact:true}).click(); await page.waitForTimeout(900); log('LOADING: '+await H.body(page,20,40)); await sw('01-loading');
 await page.waitForTimeout(9000); await page.unroute('**/rest/v1/rpc/**');
 // many
 log('MANY(4): '+(await H.body(page,24,60)).slice(0,500)); await sw('02-many-4-classes');
 // empty
 await page.getByRole('button',{name:'Sun, 13 Dec',exact:true}).click(); await page.waitForTimeout(3000); log('EMPTY: '+await H.body(page,24,40)); await sw('03-empty-day');
 // one
 await page.getByRole('button',{name:'Thu, 10 Dec',exact:true}).click(); await page.waitForTimeout(3000); log('ONE: '+await H.body(page,24,45)); await sw('04-one-class');
 // singular/plural child count in class card
 log('child counts: '+(await L.text(page,8000)).split('\n').filter(l=>/\d+ child/.test(l)).join(' | '));
}
